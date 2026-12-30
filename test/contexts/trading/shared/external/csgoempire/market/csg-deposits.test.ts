import type { DepositTradeStatusUpdate } from "@/contexts/trading/deposit/infrastructure/ws/csgoempire/deposit-trade-status";
import type { ActiveDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-active-trades";
import { depositFailedFromDocs } from "@/contexts/trading/deposit/external/ws/csgoempire/__mocks__/deposit-failed.from-docs.mock";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { csgRefusal } from "./__mocks__/csg-failures.mock";
import { ITEM_ID, ITEM_VALUE, listenTo, openMarket, refusalOf, START } from "./__builders__/market.builder";

const DAY_MS = 24 * 60 * 60_000;

let world: ReturnType<typeof openMarket>;
let received: unknown[];

const list = async (cents = ITEM_VALUE): Promise<number> => {
    await world.http.post("/trading/deposit", { body: { items: [{ id: ITEM_ID, coin_value: cents }] } });
    return dataOf(received.at(-1)).id;
};
const dataOf = (event: unknown) => (event as [DepositTradeStatusUpdate])[0].data;
const statuses = () => received.map((event) => dataOf(event).status);
const send = async (id: number) => {
    jest.advanceTimersByTime(3_000);
    await world.http.post(`/trading/deposit/${id}/sent`);
    jest.advanceTimersByTime(7_000);
};
const activeDeposits = async () => {
    const { data } = await world.http.get<{ data: { deposits: ActiveDeposit[] } }>("/trading/user/trades");
    return data.deposits;
};
const actOn = (id: number, action: string) => refusalOf(world.http.post(`/trading/deposit/${id}/${action}`));

describe("CSGOEmpire deposits", () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: START });
        world = openMarket();
        received = listenTo(world.account, "trade_status");
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe("Real messages, captured from one deposit", () => {
        beforeEach(async () => {
            const id = await list();
            world.market.deposits.buyerBuys(id, world.buyer);
            await send(id);
            world.market.deposits.buyerReceives(id);
        });

        it("Should report the statuses in the real order, with one message without status", () => {
            expect(statuses()).toEqual([2, 4, 3, undefined, 5, 13]);
        });

        it("Should show each field only in the messages that really had it", () => {
            const [listed, confirming, sending, clicked, sent, reversible] = received.map(dataOf);

            expect(listed).not.toHaveProperty("status_message");
            expect(listed.tradeoffer_id).toBeUndefined();
            expect(confirming.metadata).toBeUndefined();
            expect(confirming.tradeoffer_id).toBeNumber();
            expect(Object.keys(sending.metadata!).toSorted()).toEqual([
                "expires_at",
                "item_validation",
                "partner",
                "trade_url",
            ]);
            expect(Object.keys(clicked.metadata!)).toEqual(["seller_clicked_send_at"]);
            expect(sent.metadata!.item_validation!.validItemDetected).toBeTrue();
            expect(sent.metadata!.expires_at!).toBeGreaterThan(sending.metadata!.expires_at!);
            expect(reversible.metadata).toMatchObject({ partial_payment: { paid_at: null } });
            expect(sent.item.wear).toBeNumber();
            expect(reversible.item).not.toHaveProperty("wear");
            expect(reversible.item.asset_id).toBeNumber();
        });
    });

    describe("Listings, seen in production", () => {
        it("Should call a listing Processing in the active trades and nothing in the live message", async () => {
            await list();

            expect(dataOf(received.at(-1))).not.toHaveProperty("status_message");
            expect(await activeDeposits()).toMatchObject([{ status: 2, status_message: "Processing" }]);
        });

        it("Should say that the seller cancelled the listing", async () => {
            const id = await list();
            await actOn(id, "cancel");

            expect(dataOf(received.at(-1))).toMatchObject({ status: 8, status_message: "Trade canceled by depositor" });
        });

        it("Should give a new deposit id to an item that is listed again", async () => {
            const cancelled = await list();
            await actOn(cancelled, "cancel");
            const listed = await list();

            expect(listed).not.toBe(cancelled);
            expect((await activeDeposits()).map(({ id }) => id)).toEqual([listed]);
        });

        it("Should repeat the held money with nothing new in later reads", async () => {
            const id = await list();
            world.market.deposits.buyerBuys(id, world.buyer);
            await send(id);
            world.market.deposits.buyerReceives(id);
            const first = await activeDeposits();
            jest.advanceTimersByTime(DAY_MS);

            expect(first).toMatchObject([{ id, status: 13 }]);
            expect(await activeDeposits()).toEqual(first);
        });
    });

    describe("Recommended price, seen on real deposits", () => {
        const RISEN_CENTS = ITEM_VALUE + 250;

        it("Should follow the market on the deposit, in coin cents, in the next message", async () => {
            const id = await list();
            world.market.deposits.recommend(id, RISEN_CENTS);
            world.market.deposits.buyerBuys(id, world.buyer);

            expect(received.map((event) => dataOf(event).suggested_price)).toEqual([ITEM_VALUE, RISEN_CENTS]);
        });

        it("Should follow the market on the deposit but not on its item, in decimal coins, in the active trades", async () => {
            const id = await list();
            world.market.deposits.recommend(id, RISEN_CENTS);

            expect(await activeDeposits()).toMatchObject([
                { suggested_price: RISEN_CENTS, item: { suggested_price: ITEM_VALUE / 100 } },
            ]);
        });

        it("Should send no price on the item of a message", async () => {
            await list();

            expect(dataOf(received.at(-1)).item).not.toHaveProperty("suggested_price");
        });
    });

    describe("Statuses the docs name, with fields no real message has shown yet", () => {
        it("Should credit the coins when the trade protection ends", async () => {
            const id = await list();
            world.market.deposits.buyerBuys(id, world.buyer);
            await send(id);
            world.market.deposits.buyerReceives(id);
            jest.advanceTimersByTime(7 * DAY_MS);

            expect(statuses().at(-1)).toBe(10);
            expect(world.account.balance).toBe(10_000 + ITEM_VALUE);
        });

        it("Should time out a sale that is not sent before its deadline", async () => {
            const id = await list();
            world.market.deposits.buyerBuys(id, world.buyer);
            jest.advanceTimersByTime(DAY_MS);

            expect(statuses()).toEqual([2, 4, 3, 9]);
            expect(await actOn(id, "sent")).toEqual(csgRefusal(HttpStatus.BAD_REQUEST));
        });

        it("Should penalize the buyer by itself, after the deadline of a sent sale, when asked to", async () => {
            world.market.deposits.unacceptedEnding = "penalized";
            const id = await list();
            world.market.deposits.buyerBuys(id, world.buyer);
            await send(id);
            jest.advanceTimersByTime(DAY_MS);

            expect(statuses()).toEqual([2, 4, 3, undefined, 5, 13]);
        });

        it("Should cancel a sale and reverse a completed one", async () => {
            const id = await list();
            world.market.deposits.buyerBuys(id, world.buyer);
            world.market.deposits.buyerCancels(id);
            world.market.deposits.reverse(id);

            expect(statuses().slice(-2)).toEqual([8, 14]);
        });
    });

    describe("A sale the buyer never accepts, seen in production", () => {
        it("Should become reversible unverified, then cancelled by support, and never paid", async () => {
            const id = await list();
            world.market.deposits.buyerBuys(id, world.buyer);
            await send(id);
            world.market.deposits.buyerMissesDeadline(id);
            world.market.deposits.supportCancels(id);
            jest.advanceTimersByTime(8 * DAY_MS);

            expect(received.slice(-2).map(dataOf)).toMatchObject([
                { status: 13, metadata: { verified_as_accepted_by_automation: false } },
                { status: 8, status_message: "Cancelled by admin.  Reason: Buyer did not accept in time." },
            ]);
            expect(world.account.balance).toBe(10_000);
        });
    });

    describe("Calls, from the docs", () => {
        it("Should sell to the highest bidder when the auction ends", async () => {
            const id = await list();
            world.market.deposits.buyerBids(id, world.buyer, 1_020);
            jest.advanceTimersByTime(184_000);

            expect(statuses()).toEqual([2, 2, 4, 3]);
            expect(dataOf(received.at(-1)).total_value).toBe(1_020);
        });

        it("Should sell now only with a bid", async () => {
            const id = await list();
            const refused = await actOn(id, "sell");
            world.market.deposits.buyerBids(id, world.buyer, 1_020);
            const sold = await actOn(id, "sell");

            expect(refused).toEqual(csgRefusal(HttpStatus.BAD_REQUEST));
            expect(sold).toBeUndefined();
        });

        it("Should cancel only without bids", async () => {
            const id = await list();
            world.market.deposits.buyerBids(id, world.buyer, 1_020);

            expect(await actOn(id, "cancel")).toEqual(csgRefusal(HttpStatus.BAD_REQUEST));
        });

        it("Should show the new price in the active trades", async () => {
            const id = await list(2_000);
            await world.http.patch(`/trading/deposit/${id}`, { body: { coin_value: 1_900 } });

            expect(await activeDeposits()).toMatchObject([{ id, total_value: 1_900, status: 2 }]);
        });

        it("Should send deposit_failed for an item that is already deposited", async () => {
            const failures = listenTo(world.account, "deposit_failed");
            await list();
            await world.http.post("/trading/deposit", { body: { items: [{ id: ITEM_ID, coin_value: 1 }] } });
            const [example] = depositFailedFromDocs();

            expect(failures).toEqual([
                [{ response: { ...example.response, data: { ...example.response.data, item_id: ITEM_ID } } }],
            ]);
        });
    });
});
