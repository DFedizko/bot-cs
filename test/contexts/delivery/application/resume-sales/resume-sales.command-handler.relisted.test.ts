import type { Container } from "inversify";
import { alertsOf } from "@/__builders__/alerts.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { ResumeSalesCommand } from "@/contexts/delivery/application/resume-sales/resume-sales.command";
import { SALE_ALERT, SALE_LOG_EVENTS } from "@/contexts/delivery/application/sale.log-events";
import { SALE_OFFER_WATCH, RESUME_SALES_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import type { TradeStatus } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-status";
import type { GetActiveTradesDeposit } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import { STEAM_OFFER_STATE, type SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import { BUYER_STEAM_ID, DEPOSIT_ID, STRANGER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { DEPOSIT_EXPIRES_AT_SECONDS, tradeDeposit } from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { sentOffers } from "../__builders__/delivery-scenario.builder";
import { givenSale } from "../send-sale-offer/__builders__/selling-scenario.builder";
import { depositIn, ourSaleOffer } from "../check-sale-offer/__builders__/followed-sale.builder";
import { OTHER_DEPOSIT_ID, SALE_OFFER_ID } from "../__mocks__/sale-offer.mock";
import { moveClockTo } from "../../__builders__/tracking.builder";

const SENDING: TradeStatus = 3;
const SENT: TradeStatus = 5;
const CANCELED: TradeStatus = 8;
const TEN_MINUTES_MS = 600_000;
const NEWER_ID = "7555000900";
const LISTED_AT = Date.parse(`${tradeDeposit().created_at}Z`);

const restartWith = async (deposits: GetActiveTradesDeposit[], offers: SteamTradeOffer[]): Promise<void> => {
    givenSale(container, { deposits, offers });
    await container.getAsync(COMMAND_BUS);
    moveClockTo(container, DEPOSIT_EXPIRES_AT_SECONDS * 1000 - TEN_MINUTES_MS);
};
const resume = async (): Promise<void> =>
    (await container.getAsync(RESUME_SALES_HANDLER)).handle(new ResumeSalesCommand(ACCOUNT_ID));
const ourOfferState = async (id = SALE_OFFER_ID): Promise<number | undefined> =>
    (await sentOffers(container)).find((offer) => offer.id === id)?.state;

let container: Container;

describe("ResumeSalesCommandHandler with an item listed again", () => {
    const cancelledAt = (createdAt: number | null): SteamTradeOffer =>
        ourSaleOffer({ state: STEAM_OFFER_STATE.CANCELED, createdAt });

    beforeEach(() => {
        container = testContainer();
    });

    it("Should not follow it as the current sale's", async () => {
        await restartWith([depositIn(SENT)], [cancelledAt(LISTED_AT - 1)]);

        await resume();

        expect(container.get(SALE_OFFER_WATCH).find(DEPOSIT_ID)).toBeUndefined();
        expect(alertsOf(container, SALE_ALERT)).toEqual([]);
    });

    describe("When the marketplace still lists the cancelled sale", () => {
        const LISTED_AGAIN_AT = LISTED_AT + 60_000;
        const listedAgain = (): GetActiveTradesDeposit => ({
            ...depositIn(SENT),
            id: OTHER_DEPOSIT_ID,
            created_at: new Date(LISTED_AGAIN_AT).toISOString().slice(0, -1),
        });

        it("Should keep the new sale's offer open and follow it", async () => {
            const offers = [cancelledAt(LISTED_AT + 1), ourSaleOffer({ id: NEWER_ID, createdAt: LISTED_AGAIN_AT })];
            await restartWith([depositIn(CANCELED), listedAgain()], offers);

            await resume();

            expect(await ourOfferState(NEWER_ID)).toBe(STEAM_OFFER_STATE.ACTIVE);
            expect(container.get(SALE_OFFER_WATCH).find(OTHER_DEPOSIT_ID)?.tradeOfferId).toBe(NEWER_ID);
            expect(alertsOf(container, SALE_ALERT)).toEqual([]);
        });

        it.each([
            ["the old sale first, to the same buyer", BUYER_STEAM_ID, false],
            ["the old sale first, to another buyer", STRANGER_STEAM_ID, false],
            ["the new sale first, to the same buyer", BUYER_STEAM_ID, true],
            ["the new sale first, to another buyer", STRANGER_STEAM_ID, true],
        ])("Should replace the old offer still open, listing %s", async (_case, partner, newerFirst) => {
            const deposits = [depositIn(CANCELED), { ...listedAgain(), status: SENDING }];
            const oldOffer = ourSaleOffer({ partner, createdAt: LISTED_AT + 1 });
            await restartWith(newerFirst ? deposits.toReversed() : deposits, [oldOffer]);

            await resume();

            const [old, sent, ...more] = await sentOffers(container);
            expect(old.state).toBe(STEAM_OFFER_STATE.CANCELED);
            expect(sent).toMatchObject({ partner: BUYER_STEAM_ID, state: STEAM_OFFER_STATE.ACTIVE });
            expect(more).toEqual([]);
            expect(container.get(SALE_OFFER_WATCH).find(OTHER_DEPOSIT_ID)?.tradeOfferId).toBe(sent.id);
            expect(alertsOf(container, SALE_ALERT)).toEqual([]);
        });

        it("Should still cancel the open offer of the cancelled sale", async () => {
            await restartWith([depositIn(CANCELED), listedAgain()], [ourSaleOffer({ createdAt: LISTED_AT + 1 })]);

            await resume();

            expect(await ourOfferState()).toBe(STEAM_OFFER_STATE.CANCELED);
        });
    });

    it.each([
        ["was created after the listing", LISTED_AT + 1],
        ["has an unknown creation", null],
    ])("Should still raise the security alert for a cancelled offer that %s", async (_case, createdAt) => {
        await restartWith([depositIn(SENT)], [cancelledAt(createdAt)]);

        await resume();

        expect(alertsOf(container, SALE_ALERT).map(({ event }) => event)).toEqual([
            SALE_LOG_EVENTS.CANCELLED_BY_UNKNOWN,
        ]);
    });
});
