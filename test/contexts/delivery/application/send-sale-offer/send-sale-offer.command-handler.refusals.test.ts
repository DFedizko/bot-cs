import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { CLOCK, SEND_SALE_OFFER_HANDLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import { ClockFakeAdapter } from "@/contexts/delivery/external/scheduling/clock.fake-adapter";
import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { SendSaleOfferProps } from "@/contexts/delivery/application/send-sale-offer/send-sale-offer.command";
import { SaleOfferNotSentEvent } from "@/contexts/delivery/application/send-sale-offer/sale-offer-not-sent.event";
import { SaleOfferNotSentReason } from "@/contexts/delivery/application/send-sale-offer/sale-offer-not-sent-reason";
import { Sale } from "@/contexts/delivery/domain/sale-offer/sale";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import {
    BUYER_STEAM_ID,
    DEADLINE,
    DEPOSIT_ID,
    STRANGER_STEAM_ID,
    STRANGER_TRADE_URL,
} from "@/contexts/delivery/domain/__builders__/sale.builder";
import type { GetActiveTradesDeposit } from "@/contexts/delivery/infrastructure/http/csgoempire/get-active-trades";
import type { SteamTradeOffer } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import {
    buyerPartner,
    DEPOSIT_EXPIRES_AT_SECONDS,
    tradeDeposit,
} from "../../external/http/csgoempire/__mocks__/trade-deposit.mock";
import { steamEconItem, steamTradeOffer } from "../../external/steam/__mocks__/steam-trade-offer.mock";
import { sentOffers, steamSession } from "../__builders__/delivery-scenario.builder";
import { sendSaleOfferCommand } from "../__mocks__/send-sale-offer-command.mock";
import { givenSale } from "./__builders__/selling-scenario.builder";

const OTHER_APP_ID = 440;
const MS_IN_SECOND = 1000;
const OTHER_DEPOSIT_ID = 1;
const SENT_STATUS = 5;
const PRIOR_OFFER_ID = "7555000222";
const OTHER_PRIOR_OFFER_ID = "7555000444";
const DECLINED_OFFER_IDS = [PRIOR_OFFER_ID, "7555000555", "7555000666"];
const EARLIER_EXPIRY_SECONDS = DEPOSIT_EXPIRES_AT_SECONDS - 600;
const OTHER_ASSET_ID = 11122233344;

type Refusal = {
    scenario: string;
    reason: SaleOfferNotSentReason;
    command?: Partial<SendSaleOfferProps>;
    deposits?: GetActiveTradesDeposit[];
    offers?: SteamTradeOffer[];
    emptyInventory?: boolean;
    nowMs?: number;
    alert: boolean;
};

const priorOffer = (overrides: Partial<SteamTradeOffer>): SteamTradeOffer =>
    steamTradeOffer({
        id: PRIOR_OFFER_ID,
        partner: BUYER_STEAM_ID,
        isOurOffer: true,
        itemsToGive: [steamEconItem()],
        itemsToReceive: [],
        ...overrides,
    });

const REFUSALS: Refusal[] = [
    {
        scenario: "the item is not a CS2 item",
        reason: SaleOfferNotSentReason.INVALID_SALE,
        command: { appId: OTHER_APP_ID },
        alert: true,
    },
    {
        scenario: "the trade url belongs to someone else than the buyer",
        reason: SaleOfferNotSentReason.TRADE_URL_NOT_BUYERS,
        command: { tradeUrl: STRANGER_TRADE_URL },
        alert: true,
    },
    {
        scenario: "too little time is left before the deadline to send and mark the offer",
        reason: SaleOfferNotSentReason.DEADLINE_PASSED,
        nowMs: Date.parse(DEADLINE) - Sale.SEND_MARGIN_MS,
        alert: true,
    },
    {
        scenario: "the marketplace's own deadline has passed",
        reason: SaleOfferNotSentReason.DEADLINE_PASSED,
        deposits: [tradeDeposit({ metadata: { ...tradeDeposit().metadata, expires_at: EARLIER_EXPIRY_SECONDS } })],
        nowMs: EARLIER_EXPIRY_SECONDS * MS_IN_SECOND - Sale.SEND_MARGIN_MS,
        alert: true,
    },
    {
        scenario: "the marketplace has no such active deposit",
        reason: SaleOfferNotSentReason.TRADE_NOT_WAITING,
        deposits: [tradeDeposit({ id: OTHER_DEPOSIT_ID })],
        alert: false,
    },
    {
        scenario: "the marketplace no longer waits for our offer",
        reason: SaleOfferNotSentReason.TRADE_NOT_WAITING,
        deposits: [tradeDeposit({ status: SENT_STATUS, status_message: "Sent" })],
        alert: false,
    },
    {
        scenario: "the marketplace names another buyer",
        reason: SaleOfferNotSentReason.TRADE_MISMATCH,
        deposits: [
            tradeDeposit({
                metadata: {
                    ...tradeDeposit().metadata,
                    partner: buyerPartner({ steam_id: STRANGER_STEAM_ID }),
                },
            }),
        ],
        alert: true,
    },
    {
        scenario: "the marketplace names another asset",
        reason: SaleOfferNotSentReason.TRADE_MISMATCH,
        deposits: [tradeDeposit({ item: { ...tradeDeposit().item, asset_id: OTHER_ASSET_ID } })],
        alert: true,
    },
    {
        scenario: "the item is no longer tradable in our inventory",
        reason: SaleOfferNotSentReason.ASSET_NOT_TRADABLE,
        emptyInventory: true,
        alert: true,
    },
    {
        scenario: "an offer already gives the item to someone else",
        reason: SaleOfferNotSentReason.SUSPICIOUS_OFFER,
        offers: [priorOffer({ partner: STRANGER_STEAM_ID })],
        alert: true,
    },
    {
        scenario: "the buyer already accepted an offer for the item",
        reason: SaleOfferNotSentReason.ALREADY_DELIVERED,
        offers: [priorOffer({ state: STEAM_OFFER_STATE.ACCEPTED })],
        alert: false,
    },
    {
        scenario: "an earlier offer for the item was cancelled",
        reason: SaleOfferNotSentReason.PREVIOUS_OFFER_CLOSED,
        offers: [priorOffer({ state: STEAM_OFFER_STATE.CANCELED })],
        alert: true,
    },
    {
        scenario: "the buyer declined the earlier offer and no re-send was asked",
        reason: SaleOfferNotSentReason.PREVIOUS_OFFER_DECLINED,
        offers: [priorOffer({ state: STEAM_OFFER_STATE.DECLINED })],
        alert: false,
    },
    {
        scenario: "the buyer declined more offers than we may re-send",
        reason: SaleOfferNotSentReason.RESEND_LIMIT_REACHED,
        command: { replacesOfferId: PRIOR_OFFER_ID },
        offers: DECLINED_OFFER_IDS.map((id) => priorOffer({ id, state: STEAM_OFFER_STATE.DECLINED })),
        alert: true,
    },
    {
        scenario: "the offer to replace was not declined",
        reason: SaleOfferNotSentReason.REPLACED_OFFER_NOT_DECLINED,
        command: { replacesOfferId: OTHER_PRIOR_OFFER_ID },
        offers: [priorOffer({ state: STEAM_OFFER_STATE.DECLINED })],
        alert: true,
    },
    {
        scenario: "several open offers give the item",
        reason: SaleOfferNotSentReason.SEVERAL_OPEN_OFFERS,
        offers: [priorOffer({}), priorOffer({ id: "7555000333", state: STEAM_OFFER_STATE.ACTIVE })],
        alert: true,
    },
];

const arrange = (refusal: Refusal): void => {
    givenSale(container, {
        deposits: refusal.deposits,
        offers: refusal.offers,
        steam: refusal.emptyInventory ? { inventory: [] } : {},
    });
    if (refusal.nowMs !== undefined) advanceClockTo(refusal.nowMs);
};

const advanceClockTo = (nowMs: number): void => {
    const clock = new ClockFakeAdapter();
    clock.advance(nowMs - clock.now());
    container.rebind(CLOCK).toConstantValue(clock);
};

const sendSaleOffer = (refusal: Refusal): Promise<void> =>
    container.get(SEND_SALE_OFFER_HANDLER).handle(sendSaleOfferCommand(refusal.command));

let container: Container;

describe("SendSaleOfferCommandHandler refusals", () => {
    beforeEach(() => {
        container = testContainer();
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
    });

    describe.each(REFUSALS)("When $scenario", (refusal) => {
        it("Should send no new offer", async () => {
            arrange(refusal);
            const sendSpy = jest.spyOn(steamSession(container), "sendOffer");

            await sendSaleOffer(refusal);

            expect(sendSpy).not.toHaveBeenCalled();
        });

        it("Should confirm nothing", async () => {
            arrange(refusal);
            const confirmSpy = jest.spyOn(steamSession(container), "confirmOffer");

            await sendSaleOffer(refusal);

            expect(confirmSpy).not.toHaveBeenCalled();
        });

        it("Should report the offer was not sent, with the reason", async () => {
            arrange(refusal);
            const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");

            await sendSaleOffer(refusal);

            const [[[event]]] = publishSpy.mock.calls;
            expect(event).toBeInstanceOf(SaleOfferNotSentEvent);
            expect(event.payload).toMatchObject({
                accountId: ACCOUNT_ID,
                depositId: DEPOSIT_ID,
                reason: refusal.reason,
            });
        });

        it(`Should ${refusal.alert ? "" : "not "}raise an alert`, async () => {
            arrange(refusal);
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");

            await sendSaleOffer(refusal);

            expect(alertSpy).toHaveBeenCalledTimes(refusal.alert ? 1 : 0);
        });
    });

    it("Should leave existing offers untouched when it refuses", async () => {
        arrange(REFUSALS[1]);

        await sendSaleOffer(REFUSALS[1]);

        expect(await sentOffers(container)).toEqual([]);
    });
});
