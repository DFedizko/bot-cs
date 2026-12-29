import { alertsOf } from "@/__builders__/alerts.builder";
import { DEPOSIT_ALERT } from "@/contexts/trading/deposit/application/deposit-alert";
import { logged } from "@/__builders__/logged.builder";
import type { Container } from "inversify";
import { ASYNC_EVENT_BUS, CLOCK } from "@/packages/external/di/packages.identifiers";
import { PUBLISH_ITEM_SOLD_HANDLER, SALE_PROGRESS } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { PublishItemSoldCommandHandler } from "@/contexts/trading/deposit/application/publish-item-sold/publish-item-sold.command-handler";
import { PublishItemSoldCommand } from "@/contexts/trading/deposit/application/publish-item-sold/publish-item-sold.command";
import { ItemSoldEvent } from "@/contexts/shared-kernel/events/item-sold.event";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { ClockFakeAdapter } from "../../../../../packages/external/clock/clock.fake-adapter";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import {
    activeDeposit,
    BUYER_STEAM_ID,
    BUYER_TRADE_URL,
    DEPOSIT_ASSET_ID,
    DEPOSIT_EXPIRES_AT,
    DEPOSIT_ID,
    DEPOSIT_MARKET_NAME,
    DEPOSIT_RECOMMENDED_CENTS,
    DEPOSIT_UPDATED_AT,
    DEPOSIT_UPDATED_AT_MS,
    DEPOSIT_VALUE,
} from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;
const MS_IN_SECOND = 1000;
const DEADLINE_MS = DEPOSIT_EXPIRES_AT * MS_IN_SECOND;
const LISTED = { status: 2, status_message: "Processing" } as const;
const HOUR_IN_SECONDS = 3600;
const LATER_DEADLINE = DEPOSIT_UPDATED_AT_MS / MS_IN_SECOND + HOUR_IN_SECONDS;
const UNREADABLE_TIME = "not a time";
const OTHER_GAME_APP_ID = 570;
const SENT_OFFER_ID = "7712345678";
const command = (accountId = DEPOSITOR_ACCOUNT_ID) => new PublishItemSoldCommand(accountId, DEPOSIT_ID);
const withMetadata = (metadata: Partial<ReturnType<typeof activeDeposit>["metadata"]>) =>
    activeDeposit({ metadata: { ...activeDeposit().metadata, ...metadata } });

let container: Container;

const quietContainer = (scenario: Parameters<typeof depositTestContainer>[0]) => {
    const quiet = depositTestContainer(scenario);
    return quiet;
};

const publishSpyOf = () => jest.spyOn(container.get(ASYNC_EVENT_BUS), "publish").mockResolvedValue();

describe("PublishItemSoldCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should announce the sold item with what delivery needs to send it", async () => {
        const publishSpy = publishSpyOf();

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({
                name: ItemSoldEvent.EVENT_NAME,
                payload: {
                    accountId: DEPOSITOR_ACCOUNT_ID,
                    depositId: DEPOSIT_ID,
                    assetId: String(DEPOSIT_ASSET_ID),
                    appId: 730,
                    marketHashName: DEPOSIT_MARKET_NAME,
                    buyerSteamId: BUYER_STEAM_ID,
                    tradeUrl: BUYER_TRADE_URL,
                    deadline: new Date(DEADLINE_MS).toISOString(),
                    coinValue: DEPOSIT_VALUE,
                    recommendedCents: DEPOSIT_RECOMMENDED_CENTS,
                    reportedAt: DEPOSIT_UPDATED_AT_MS,
                },
            }),
        ]);
    });

    it("Should announce the coins the item sold for", async () => {
        const publishSpy = publishSpyOf();

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledWith([
            expect.objectContaining({ payload: expect.objectContaining({ coinValue: DEPOSIT_VALUE }) }),
        ]);
    });

    describe("the recommended price at the sale", () => {
        const { SALE_PRICE_FRESH_MS } = PublishItemSoldCommandHandler;

        const stillWaiting = { ...activeDeposit().metadata, expires_at: LATER_DEADLINE };

        const announcedPriceAt = async (now: number, updated_at = DEPOSIT_UPDATED_AT): Promise<number | null> => {
            container = quietContainer({ deposits: [activeDeposit({ metadata: stillWaiting, updated_at })] });
            container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(now));
            const publishSpy = publishSpyOf();
            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());
            const [[[event]]] = publishSpy.mock.calls;
            return (event as ItemSoldEvent).payload.recommendedCents;
        };

        it("Should announce the price read right after the sale", async () => {
            const recommendedCents = await announcedPriceAt(DEPOSIT_UPDATED_AT_MS + SALE_PRICE_FRESH_MS);

            expect(recommendedCents).toBe(DEPOSIT_RECOMMENDED_CENTS);
        });

        it("Should leave unknown a price read long after the sale, because it follows the market", async () => {
            const recommendedCents = await announcedPriceAt(DEPOSIT_UPDATED_AT_MS + SALE_PRICE_FRESH_MS + 1);

            expect(recommendedCents).toBeNull();
        });

        it("Should leave the price unknown when CSGOEmpire doesn't say when the item was sold", async () => {
            const recommendedCents = await announcedPriceAt(DEPOSIT_UPDATED_AT_MS, UNREADABLE_TIME);

            expect(recommendedCents).toBeNull();
        });
    });

    it("Should announce a sold item only once", async () => {
        const publishSpy = publishSpyOf();
        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledTimes(1);
    });

    it("Should announce it again when no offer was sent within the hold", async () => {
        const publishSpy = publishSpyOf();
        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());
        (container.get(CLOCK) as ClockFakeAdapter).advance(PublishItemSoldCommandHandler.REANNOUNCE_AFTER_MS);

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledTimes(2);
    });

    it("Should not announce it again before the hold ends", async () => {
        const publishSpy = publishSpyOf();
        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());
        (container.get(CLOCK) as ClockFakeAdapter).advance(PublishItemSoldCommandHandler.REANNOUNCE_AFTER_MS - 1);

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledTimes(1);
    });

    it("Should announce it again after a failed publish", async () => {
        const publishSpy = publishSpyOf().mockRejectedValueOnce(new Error("bus down"));
        await expect(container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command())).rejects.toThrow();

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).toHaveBeenCalledTimes(2);
    });

    it("Should not announce a deposit CSGOEmpire no longer lists", async () => {
        container = quietContainer({ deposits: [] });
        const publishSpy = publishSpyOf();

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).not.toHaveBeenCalled();
    });

    it("Should not announce a deposit no buyer is waiting for", async () => {
        container = quietContainer({ deposits: [activeDeposit(LISTED)] });
        const publishSpy = publishSpyOf();

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).not.toHaveBeenCalled();
    });

    it("Should not announce a sale whose offer was already sent", async () => {
        container.get(SALE_PROGRESS).recordOfferSent(DEPOSIT_ID, SENT_OFFER_ID);
        const publishSpy = publishSpyOf();

        await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

        expect(publishSpy).not.toHaveBeenCalled();
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const publishing = container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command(OTHER_ACCOUNT_ID));

        await expect(publishing).rejects.toBeInstanceOf(UnknownAccountError);
    });

    describe("when the sale isn't safe to deliver", () => {
        it("Should not announce it once the deadline has passed", async () => {
            container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(DEADLINE_MS));
            const publishSpy = publishSpyOf();

            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

            expect(publishSpy).not.toHaveBeenCalled();
        });

        it("Should alert once that the deadline passed", async () => {
            container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(DEADLINE_MS));
            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

            expect(alertsOf(container, DEPOSIT_ALERT)).toEqual([expect.objectContaining({ level: "error" })]);
        });

        it("Should not announce it when the trade URL's partner isn't the buyer", async () => {
            const url = "https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=x";
            container = quietContainer({ deposits: [withMetadata({ trade_url: url })] });
            const publishSpy = publishSpyOf();

            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

            expect(publishSpy).not.toHaveBeenCalled();
        });

        it("Should never log the buyer's trade URL", async () => {
            const url = "https://steamcommunity.com/tradeoffer/new/?partner=4000000001&token=secret-token";
            container = quietContainer({ deposits: [withMetadata({ trade_url: url })] });

            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

            expect(JSON.stringify(logged(container).entries)).not.toContain("secret-token");
        });

        it("Should not announce a sale CSGOEmpire sends no trade URL for", async () => {
            container = quietContainer({ deposits: [withMetadata({ trade_url: undefined })] });
            const publishSpy = publishSpyOf();

            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

            expect(publishSpy).not.toHaveBeenCalled();
        });

        it("Should not announce a sale CSGOEmpire sends no deadline for", async () => {
            container = quietContainer({ deposits: [withMetadata({ expires_at: undefined })] });
            const publishSpy = publishSpyOf();

            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

            expect(publishSpy).not.toHaveBeenCalled();
        });

        it("Should not announce an item of another game", async () => {
            const template = activeDeposit();
            const deposit = { ...template, item: { ...template.item, app_id: OTHER_GAME_APP_ID } };
            container = quietContainer({ deposits: [deposit] });
            const publishSpy = publishSpyOf();

            await container.get(PUBLISH_ITEM_SOLD_HANDLER).handle(command());

            expect(publishSpy).not.toHaveBeenCalled();
        });
    });
});
