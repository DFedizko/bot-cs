import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { TradeRecordStatus } from "@/contexts/trade-records/domain/trade-record/trade-record-status";
import { serverError } from "@/contexts/trading/shared/external/csgoempire/market/__mocks__/csg-failures.mock";
import { steamSocketClosed } from "@/contexts/delivery/external/steam/network/__mocks__/steam-errors.mock";
import type { CsgEvent } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import { DAY, HOUR, LiveWorld, MINUTE, OUR_STEAM_ID, SECOND } from "./__builders__/live-world.builder";
import {
    buyerAccepts,
    LISTING_PRICE,
    offeredAssets,
    ownItem,
    rightOffer,
    SALE_TIME,
    saleRecord,
    sellItem,
    sentOffers,
} from "./__builders__/selling.builder";

const CONFIRMING = 4;
const SENDING = 3;
const SENT = 5;
const REVERSIBLE = 13;
const SHORT_STEP = 100;
const STEPS_TO_SENT = 200;
const { ACCEPTED, CREATED_NEEDS_CONFIRMATION, ACTIVE } = STEAM_OFFER_STATE;

let world: LiveWorld;

const sale = () => world.market.deposits.salesOf(world.account)[0];
const passUntil = async (isThere: () => boolean, stepsLeft = STEPS_TO_SENT): Promise<void> => {
    if (isThere()) return;
    if (stepsLeft === 0) throw new Error("The sale never got there");
    await world.pass(SHORT_STEP, SHORT_STEP);
    return passUntil(isThere, stepsLeft - 1);
};
const offerState = () => sentOffers(world).at(-1)?.state;

const STEPS: [string, () => Promise<void>][] = [
    ["the buyer was just confirmed (4)", () => passUntil(() => sale().status === CONFIRMING)],
    [
        "CSGOEmpire asked for the item (3)",
        async () => {
            world.steam.failures.failFor(MINUTE, /^getOffers$/, steamSocketClosed());
            await passUntil(() => sale().status === SENDING);
        },
    ],
    [
        "the offer waited for its confirmation",
        async () => {
            world.steam.failures.failFor(10 * SECOND, /^confirm$/, steamSocketClosed());
            await passUntil(() => offerState() === CREATED_NEEDS_CONFIRMATION);
        },
    ],
    [
        "the offer was sent but not marked",
        async () => {
            world.market.failures.failFor(10 * SECOND, /\/sent$/, serverError());
            await passUntil(() => offerState() === ACTIVE);
        },
    ],
    ["the offer was marked as sent", () => passUntil(() => world.market.deposits.markedAsSent.length > 0)],
    ["CSGOEmpire saw the offer (5)", () => passUntil(() => sale().status === SENT)],
];

const hearTheSaleAfterRestart = async (isAccepted: boolean): Promise<number> => {
    const old: CsgEvent[] = [];
    world.account.socket.holdEvents();
    const id = await sellItem(world);
    await world.pass(SALE_TIME);
    world.account.socket.releaseEvents((held) => {
        old.push(...held);
        return [];
    });
    if (isAccepted) buyerAccepts(world, id);
    await world.restart();
    [...old, ...old].toReversed().forEach(({ event, payload }) => world.account.socket.receive(event, payload));
    await world.pass(SALE_TIME);
    return id;
};

describe("Restart during a sale", () => {
    beforeEach(async () => {
        world = await LiveWorld.open();
        ownItem(world);
    });

    afterEach(() => world.close());

    it.each(STEPS)("Should still send one offer when it stopped after %s", async (_, reach) => {
        const id = await sellItem(world);
        await reach();
        await world.restart();
        await world.pass(SALE_TIME);
        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect(offerState()).toBe(ACTIVE);

        buyerAccepts(world, id);
        await world.pass(MINUTE);

        expect(offerState()).toBe(ACCEPTED);
        expect(new Set(world.market.deposits.markedAsSent)).toEqual(new Set([id]));
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
        expect(await world.coins()).toEqual({ total: 10_000, reserved: 0 });
    });

    it("Should get the coins once when it restarts again and again during one sale", async () => {
        const id = await sellItem(world);
        await passUntil(() => sale().status === CONFIRMING);
        await world.restart();
        await passUntil(() => sale().status === SENT);
        await world.restart(10 * MINUTE);
        buyerAccepts(world, id);
        await world.restart();
        await world.pass(7 * DAY + HOUR, HOUR);
        await world.restart();
        await world.pass(DAY, HOUR);

        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect(await saleRecord(world, id)).toMatchObject({
            status: TradeRecordStatus.CREDITED,
            creditedCents: LISTING_PRICE,
        });
        expect(await world.coins()).toEqual({ total: 10_000 + LISTING_PRICE, reserved: 0 });
    });

    it.each([
        ["still waits for the buyer", false],
        ["was already accepted", true],
    ])("Should send nothing when old messages come after a restart and the offer %s", async (_, isAccepted) => {
        const id = await hearTheSaleAfterRestart(isAccepted);

        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect(offerState()).toBe(isAccepted ? ACCEPTED : ACTIVE);
        expect(new Set(world.market.deposits.markedAsSent)).toEqual(new Set([id]));
    });

    it.failing("Should record the acceptance when old messages come after a restart", async () => {
        const id = await hearTheSaleAfterRestart(true);

        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
    });

    it("Should send nothing more when it restarts during the trade protection (13)", async () => {
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        buyerAccepts(world, id);
        await world.pass(MINUTE);
        expect(sale().status).toBe(REVERSIBLE);

        await world.restart(HOUR);
        await world.pass(DAY, HOUR);

        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
        expect([world.steam.itemsOf(OUR_STEAM_ID), world.alerts()]).toEqual([[], []]);
    });

    it("Should record the acceptance and the protection that happened while it was off", async () => {
        const id = await sellItem(world);
        await world.pass(SALE_TIME);
        const back = world.restart(10 * MINUTE);
        await world.pass(SECOND);
        buyerAccepts(world, id);
        await back;
        await world.pass(20 * MINUTE);

        expect(offeredAssets(world)).toEqual([rightOffer()]);
        expect((await saleRecord(world, id))?.status).toBe(TradeRecordStatus.REVERSIBLE);
        expect(world.alerts()).toEqual([]);
    });
});
