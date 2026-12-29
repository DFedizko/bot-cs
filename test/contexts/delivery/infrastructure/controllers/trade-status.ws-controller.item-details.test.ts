import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ASYNC_EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import { PurchaseConfirmedEvent } from "@/contexts/shared-kernel/events/purchase-confirmed.event";
import { CSG_DELIVERY_WS_CLIENT, TRADE_STATUS_CONTROLLER } from "@/contexts/delivery/external/di/delivery.identifiers";
import type { TradeWithdrawalItem } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import { CsgDeliveryWsClientFakeAdapter } from "../../external/ws/csgoempire/csg-delivery.ws-client.fake-adapter";
import { caseItem, tradeWithdrawal } from "../../external/http/csgoempire/__mocks__/trade-withdrawal.mock";
import {
    BAD_DETAILS_ITEM,
    BLUE_ITEM,
    DOCUMENTED_STICKERS_ITEM,
    DOPPLER_ITEM,
    FADE_ITEM,
    FOUR_STICKERS_ITEM,
    SKIPPED_SLOT_ITEM,
} from "../../external/http/csgoempire/__mocks__/item-details.mock";
import { tradeStatus } from "./__mocks__/trade-status.mock";

const CROWN = { name: "Sticker | Crown (Foil)", slot: 0, stickerId: 4001, wear: null, offsetX: null, offsetY: null };
const DAWN = {
    name: "Sticker | Howling Dawn",
    slot: 2,
    stickerId: 4002,
    wear: null,
    offsetX: 0.25,
    offsetY: -0.5,
};
const DETAILS: { title: string; item: Partial<TradeWithdrawalItem>; details: Partial<ItemDetails> }[] = [
    { title: "a fade as sent", item: FADE_ITEM, details: { fadePercentage: 97.5, bluePercentage: null } },
    { title: "a blue as sent", item: BLUE_ITEM, details: { fadePercentage: null, bluePercentage: 62.4 } },
    {
        title: "four equal stickers",
        item: FOUR_STICKERS_ITEM,
        details: { stickers: [0, 1, 2, 3].map((slot) => ({ ...CROWN, slot })) },
    },
    {
        title: "a skipped sticker slot and a charm",
        item: SKIPPED_SLOT_ITEM,
        details: { stickers: [CROWN, DAWN], charms: [{ name: "Charm | Lil' Ava", slot: 0, charmId: 12 }] },
    },
    {
        title: "the stickers of the docs, without slots",
        item: DOCUMENTED_STICKERS_ITEM,
        details: {
            stickers: [
                { ...CROWN, slot: null, wear: 0.1 },
                { ...CROWN, name: DAWN.name, slot: null, stickerId: null },
            ],
        },
    },
    { title: "the phase of a Doppler", item: DOPPLER_ITEM, details: { phase: DopplerPhase.PHASE_2 } },
    {
        title: "what is good among bad details",
        item: BAD_DETAILS_ITEM,
        details: {
            fadePercentage: null,
            bluePercentage: 62.4,
            stickers: [{ ...CROWN, slot: null, stickerId: null }],
            charms: null,
        },
    },
];
const NOTHING_KNOWN: ItemDetails = {
    fadePercentage: null,
    bluePercentage: null,
    stickers: null,
    charms: null,
    phase: null,
};

const purchaseOf = async (item: TradeWithdrawalItem) => {
    const wsClient = new CsgDeliveryWsClientFakeAdapter();
    container.rebind(CSG_DELIVERY_WS_CLIENT).toConstantValue(wsClient);
    await container.getAsync(TRADE_STATUS_CONTROLLER);
    const publishSpy = jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish");
    await wsClient.receive("trade_status", tradeStatus({ item }));
    const events = publishSpy.mock.calls.flatMap(([published]) => published);
    return events.find((event) => event instanceof PurchaseConfirmedEvent)?.payload;
};

let container: Container;

describe("TradeStatusWsController with the details of the bought item", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(DETAILS)("Should confirm the purchase with $title", async ({ item, details }) => {
        const purchase = await purchaseOf({ ...tradeWithdrawal().item, ...item });

        expect(purchase?.itemDetails).toMatchObject(details);
    });

    it("Should confirm the purchase of a case with nothing known, when no detail is sent", async () => {
        const purchase = await purchaseOf(caseItem());

        expect(purchase?.itemDetails).toEqual(NOTHING_KNOWN);
    });

    it("Should keep the name of a Doppler as announced", async () => {
        const purchase = await purchaseOf({ ...tradeWithdrawal().item, ...DOPPLER_ITEM });

        expect(purchase?.marketHashName).toBe(DOPPLER_ITEM.market_name);
    });
});
