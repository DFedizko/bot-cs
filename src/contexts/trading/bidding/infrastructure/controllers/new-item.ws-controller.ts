import type { ItemDetails, SellerRecord, StickerDetails } from "@/contexts/shared-kernel/events/item-details";
import type { ItemSticker } from "@/contexts/trading/shared/infrastructure/csgoempire/types/item-sticker";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { NewItem } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/new-item";
import { EvaluateItemCommand } from "../../application/evaluate-item/evaluate-item.command";
import type { CsgWsClient } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.ws-client";

type NewItemEntry = NewItem[number];

export class NewItemWsController {
    private static readonly MS_PER_SECOND = 1000;
    private static readonly IMAGES = "https://community.akamai.steamstatic.com/economy/image/";
    private static readonly STICKER_IMAGE_HOST = /^https:\/\/[^/]+\/economy\/image\//;

    constructor(
        private readonly csgWsClient: CsgWsClient,
        private readonly dispatcher: CommandDispatcher,
    ) {
        csgWsClient.on("new_item", (data: NewItem) => data.forEach((item) => this.evaluate(item)));
    }

    private evaluate(item: NewItemEntry): void {
        const accountId = this.csgWsClient.accountId;
        void this.dispatcher.dispatch(
            new EvaluateItemCommand({
                itemId: item.id,
                accountId,
                itemName: item.market_name,
                price: item.purchase_price,
                referencePrice: item.suggested_price,
                aboveRecommendedPercentage: item.above_recommended_price.toString(),
                inAuction: !!item.auction_ends_at,
                endsAt: this.endOf(item),
                details: this.detailsOf(item),
                seller: this.sellerOf(item),
            }),
            { itemId: item.id, accountId },
        );
    }

    private endOf({ auction_ends_at }: NewItemEntry): number | undefined {
        return auction_ends_at ? auction_ends_at * NewItemWsController.MS_PER_SECOND : undefined;
    }

    private detailsOf(item: NewItemEntry): ItemDetails {
        return {
            imageUrl: item.icon_url ? `${NewItemWsController.IMAGES}${item.icon_url}` : null,
            type: item.item_search?.type ?? null,
            rarity: item.item_search?.rarity ?? null,
            wearName: item.wear_name || null,
            wearFloat: item.wear ?? null,
            stickers: item.stickers?.map((sticker) => this.stickerOf(sticker)) ?? null,
            fadePercentage: this.percentageOf(item.fade_percentage),
            bluePercentage: this.percentageOf(item.blue_percentage),
        };
    }

    private percentageOf(value: string | number | null | undefined): number | null {
        const text = String(value ?? "").trim();
        const percentage = Number(text);
        return text !== "" && Number.isFinite(percentage) ? percentage : null;
    }

    private stickerOf({ name, image, wear }: ItemSticker): StickerDetails {
        const imageUrl = image?.replace(NewItemWsController.STICKER_IMAGE_HOST, NewItemWsController.IMAGES) ?? null;
        return { name, imageUrl, wear: wear ?? null };
    }

    private sellerOf({ depositor_stats: stats }: NewItemEntry): SellerRecord {
        return {
            deliveryRate: stats?.delivery_rate_recent ?? stats?.delivery_rate_long ?? null,
            deliveryMinutes: stats?.delivery_time_minutes_recent ?? stats?.delivery_time_minutes_long ?? null,
        };
    }
}
