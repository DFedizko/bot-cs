// Docs: https://docs.csgoempire.com/reference/ create-deposit, check-deposit-status, update-listing-price, cancel-deposit,
// sell-now, mark-as-sent, get-active-trades, get-trade, get-cs2-inventory (.md), checked 2026-12-02.
import type { CsgDepositHttp } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/csg-deposit.http";
import type { CancelDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/cancel-deposit";
import type {
    CreateDeposit,
    CreateDepositItem,
    CreateDepositReceipt,
} from "@/contexts/trading/deposit/infrastructure/http/csgoempire/create-deposit";
import type {
    ActiveDeposit,
    GetActiveTrades,
} from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-active-trades";
import type { GetDepositStatus } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-deposit-status";
import type {
    GetInventory,
    InventoryItem,
} from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-inventory";
import type { GetTrade } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-trade";
import type { MarkDepositSent } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/mark-deposit-sent";
import type { SellDepositNow } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/sell-deposit-now";
import type { UpdateDepositPrice } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/update-deposit-price";
import { HttpError } from "@/packages/infrastructure/http/errors/http.error";
import { InternalServerError } from "@/packages/infrastructure/http/errors/internal-server.error";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import { activeDeposit, activeTrades } from "./__mocks__/active-trades.mock";
import { inventory, IN_DEPOSIT_REASON } from "./__mocks__/inventory.mock";
import {
    cancelDepositSuccess,
    createDepositSuccess,
    depositStatusCompleted,
    markSentSuccess,
    sellNowSuccess,
    updatePriceInvalid,
    updatePriceSuccess,
} from "./__mocks__/deposit-writes.mock";

export type CsgDepositFailure = "rate-limited" | "server-error";

export type CsgDepositScenario = {
    deposits?: ActiveDeposit[];
    items?: InventoryItem[];
    failure?: CsgDepositFailure;
};

const LISTED = { status: 2, status_message: "Processing" } as const;
const SENT = { status: 5, status_message: "Sent" } as const;
const EMPTY_ERROR_BODY = "{}";
const NEW_DEPOSIT_ID_OFFSET = 1000;
const NO_BIDS = 0;

export class CsgDepositHttpFakeAdapter implements CsgDepositHttp {
    private readonly deposits: Map<number, ActiveDeposit>;
    private readonly items: InventoryItem[];
    private readonly trackingCodes = new Map<string, number>();

    constructor(private readonly scenario: CsgDepositScenario = {}) {
        this.deposits = new Map((scenario.deposits ?? [activeDeposit()]).map((deposit) => [deposit.id, deposit]));
        this.items = structuredClone(scenario.items ?? inventory().data);
    }

    async createDeposit(request: CreateDeposit.Request): Promise<CreateDeposit.Response> {
        this.failIfScenario();
        const receipts = request.items.flatMap((item) => this.listItem(item));
        return { success: true, data: receipts };
    }

    async getDepositStatus(request: GetDepositStatus.Request): Promise<GetDepositStatus.Response> {
        this.failIfScenario();
        const depositId = this.trackingCodes.get(request.trackingCode);
        if (depositId === undefined) throw this.badRequest(EMPTY_ERROR_BODY);
        return { ...structuredClone(depositStatusCompleted), data: this.statusData(depositId) };
    }

    async updatePrice(request: UpdateDepositPrice.Request): Promise<UpdateDepositPrice.Response> {
        this.failIfScenario();
        const deposit = this.findByIdOrAsset(request.depositIdOrAssetId);
        if (!deposit) throw this.badRequest(JSON.stringify(updatePriceInvalid));
        this.deposits.set(deposit.id, { ...deposit, total_value: request.coin_value });
        return { ...updatePriceSuccess };
    }

    async cancelDeposit(request: CancelDeposit.Request): Promise<CancelDeposit.Response> {
        this.failIfScenario();
        const deposit = this.deposits.get(request.deposit_id);
        if (!deposit || this.hasBids(deposit)) throw this.badRequest(EMPTY_ERROR_BODY);
        this.deposits.delete(deposit.id);
        return { ...cancelDepositSuccess };
    }

    async sellNow(request: SellDepositNow.Request): Promise<SellDepositNow.Response> {
        this.failIfScenario();
        const deposit = this.deposits.get(request.deposit_id);
        if (!deposit || !this.hasBids(deposit)) throw this.badRequest(EMPTY_ERROR_BODY);
        return { ...structuredClone(sellNowSuccess), auction_data: this.auctionDataOf(deposit) };
    }

    async markAsSent(request: MarkDepositSent.Request): Promise<MarkDepositSent.Response> {
        this.failIfScenario();
        const deposit = this.deposits.get(request.deposit_id);
        if (!deposit) throw this.badRequest(EMPTY_ERROR_BODY);
        this.deposits.set(deposit.id, { ...deposit, ...SENT });
        return { ...markSentSuccess };
    }

    async getActiveTrades(): Promise<GetActiveTrades.Response> {
        this.failIfScenario();
        return activeTrades(structuredClone([...this.deposits.values()]));
    }

    async getTrade(request: GetTrade.Request): Promise<GetTrade.Response | GetTrade.NotFoundResponse> {
        this.failIfScenario();
        const deposit = this.deposits.get(request.depositId);
        if (!deposit) return { success: true, data: { bid: null, deposit: null, withdrawal: null } };
        return { success: true, data: { id: deposit.id, total_value: deposit.total_value, item_id: deposit.item_id } };
    }

    async getInventory(): Promise<GetInventory.Response> {
        this.failIfScenario();
        return inventory(structuredClone(this.items));
    }

    private failIfScenario(): void {
        if (this.scenario.failure === "rate-limited")
            throw new HttpError({ code: "TOO_MANY_REQUESTS", status: HttpStatus.TOO_MANY_REQUESTS });
        if (this.scenario.failure === "server-error") throw new InternalServerError();
    }

    private listItem(request: CreateDepositItem): CreateDepositReceipt[] {
        const item = this.items.find((candidate) => this.matches(candidate, request));
        if (!item || item.invalid) return [];
        const depositId = createDepositSuccess.data[0]!.item_id + NEW_DEPOSIT_ID_OFFSET + this.deposits.size;
        this.deposits.set(depositId, this.depositOf(depositId, item, request.coin_value));
        item.invalid = IN_DEPOSIT_REASON;
        const trackingCode = `${createDepositSuccess.data[0]!.tracking_code}${depositId}`;
        this.trackingCodes.set(trackingCode, depositId);
        return [
            {
                ...createDepositSuccess.data[0]!,
                item_id: item.id,
                asset_id: item.asset_id,
                tracking_code: trackingCode,
            },
        ];
    }

    private matches(item: InventoryItem, request: CreateDepositItem): boolean {
        return "id" in request ? item.id === request.id : item.asset_id === request.asset_id;
    }

    private depositOf(depositId: number, item: InventoryItem, coinValue: number): ActiveDeposit {
        const template = activeDeposit();
        return {
            ...template,
            ...LISTED,
            id: depositId,
            item_id: item.id,
            total_value: coinValue,
            item: { ...template.item, id: item.id, asset_id: item.asset_id, market_name: item.market_name },
        };
    }

    private statusData(depositId: number): GetDepositStatus.Response["data"] {
        const deposit = this.deposits.get(depositId);
        return { ...depositStatusCompleted.data, deposit_id: depositId, item_id: deposit?.item_id ?? depositId };
    }

    private findByIdOrAsset(depositIdOrAssetId: number): ActiveDeposit | undefined {
        return (
            this.deposits.get(depositIdOrAssetId) ??
            [...this.deposits.values()].find((deposit) => deposit.item.asset_id === depositIdOrAssetId)
        );
    }

    private hasBids(deposit: ActiveDeposit): boolean {
        return (deposit.metadata.auction_number_of_bids ?? NO_BIDS) > NO_BIDS;
    }

    private auctionDataOf(deposit: ActiveDeposit): SellDepositNow.Response["auction_data"] {
        return {
            ...sellNowSuccess.auction_data,
            id: deposit.item_id,
            auction_number_of_bids: deposit.metadata.auction_number_of_bids ?? NO_BIDS,
        };
    }

    private badRequest(message: string): HttpError {
        return new HttpError({ message, code: "BAD_REQUEST", status: HttpStatus.BAD_REQUEST });
    }
}
