import { ValueObject } from "@/packages/building-blocks/value-object";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import { AssetId } from "../delivery/asset-id";
import { SteamId } from "../delivery/steam-id";
import { TradeUrl } from "./trade-url";
import type { SaleItem } from "./sale-item";
import { UnsupportedSaleItemError } from "./errors/unsupported-sale-item.error";
import { InvalidSaleDeadlineError } from "./errors/invalid-sale-deadline.error";

export type SaleProps = {
    accountId: number;
    depositId: number;
    assetId: string;
    appId: number;
    marketHashName: string;
    buyerSteamId: string;
    tradeUrl: string;
    deadline: string;
};

export type MarketplaceTrade = { assetId: string; buyerSteamId: string; tradeUrl: string };

type SaleValue = {
    accountId: number;
    depositId: number;
    assetId: AssetId;
    buyer: SteamId;
    tradeUrl: TradeUrl;
    deadlineMs: number;
    listedAt?: number;
};

const CS_CONTEXT_ID = "2";

export class Sale extends ValueObject<SaleValue> {
    static readonly SEND_MARGIN_MS = 2 * 60 * 1000;

    static create(props: SaleProps): Sale {
        if (props.appId !== CS_APP_ID) throw new UnsupportedSaleItemError(props.appId);
        return new Sale({
            accountId: props.accountId,
            depositId: props.depositId,
            assetId: new AssetId(props.assetId),
            buyer: new SteamId(props.buyerSteamId),
            tradeUrl: new TradeUrl(props.tradeUrl),
            deadlineMs: Sale.parseDeadline(props.deadline),
        });
    }

    getAccountId(): number {
        return this.value.accountId;
    }

    getDepositId(): number {
        return this.value.depositId;
    }

    getBuyerSteamId(): string {
        return this.value.buyer.getValue();
    }

    getTradeUrl(): string {
        return this.value.tradeUrl.getValue();
    }

    getItem(): SaleItem {
        return { assetId: this.value.assetId.getValue(), appId: CS_APP_ID, contextId: CS_CONTEXT_ID };
    }

    getListedAt(): number | undefined {
        return this.value.listedAt;
    }

    isTradeUrlOfBuyer(): boolean {
        return this.value.tradeUrl.getPartnerSteamId() === this.getBuyerSteamId();
    }

    isTooLateToSend(nowMs: number): boolean {
        return nowMs >= this.value.deadlineMs - Sale.SEND_MARGIN_MS;
    }

    withDeadline(deadline: string): Sale {
        return new Sale({
            ...this.value,
            deadlineMs: Math.min(this.value.deadlineMs, Sale.parseDeadline(deadline)),
        });
    }

    withListing(listedAt: number | undefined): Sale {
        return new Sale({ ...this.value, listedAt });
    }

    isConfirmedBy(trade: MarketplaceTrade): boolean {
        return (
            trade.assetId === this.value.assetId.getValue() &&
            trade.buyerSteamId === this.getBuyerSteamId() &&
            trade.tradeUrl === this.getTradeUrl()
        );
    }

    private static parseDeadline(deadline: string): number {
        const deadlineMs = Date.parse(deadline);
        if (Number.isNaN(deadlineMs)) throw new InvalidSaleDeadlineError(deadline);
        return deadlineMs;
    }
}
