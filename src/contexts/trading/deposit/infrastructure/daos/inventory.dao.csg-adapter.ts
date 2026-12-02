import type { Pagination } from "@/packages/building-blocks/pagination";
import { PaginatorInMemory } from "@/packages/infrastructure/in-memory-query/paginator.in-memory";
import type { InventoryDao } from "../../application/list-inventory/inventory.dao";
import type { InventoryItemDto, ListInventoryResponse } from "../../application/list-inventory/list-inventory.response";
import type { OwnAccount } from "../../application/own-account";
import type { CsgDepositHttp } from "../http/csgoempire/csg-deposit.http";
import type { InventoryItem } from "../http/csgoempire/get-inventory";
import { CsgErrorClassifier } from "../gateways/csg-error.classifier";

const LIST_INVENTORY = "list the inventory";

export class InventoryDaoCsgAdapter implements InventoryDao {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly http: CsgDepositHttp,
    ) {}

    async list(accountId: number, pagination: Pagination): Promise<ListInventoryResponse> {
        this.ownAccount.verify(accountId);
        const { data } = await CsgErrorClassifier.guard(LIST_INVENTORY, () => this.http.getInventory());
        const depositable = data.filter((item) => this.isDepositable(item));
        const page = PaginatorInMemory.paginate(depositable, pagination);
        return { ...page, items: page.items.map((item) => this.mapToDto(item)) };
    }

    private isDepositable({ invalid, tradable, tradelock }: InventoryItem): boolean {
        return invalid === undefined && tradable && !tradelock;
    }

    private mapToDto(item: InventoryItem): InventoryItemDto {
        return {
            itemId: item.id,
            assetId: String(item.asset_id),
            marketHashName: item.market_name,
            marketValue: item.market_value,
            wear: item.wear,
            iconUrl: item.icon_url,
        };
    }
}
