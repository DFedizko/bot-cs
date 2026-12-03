import type { Pagination } from "@/packages/building-blocks/pagination";
import { PaginatorInMemory } from "@/packages/infrastructure/in-memory-query/paginator.in-memory";
import type { DepositsDao } from "../../application/list-deposits/deposits.dao";
import type { DepositDto, ListDepositsResponse } from "../../application/list-deposits/list-deposits.response";
import type { OwnAccount } from "../../application/own-account";
import type { CsgDepositHttp } from "../http/csgoempire/csg-deposit.http";
import type { ActiveDeposit } from "../http/csgoempire/get-active-trades";
import { CsgErrorClassifier } from "../gateways/csg-error.classifier";

const LIST_DEPOSITS = "list the active deposits";
const MS_IN_SECOND = 1000;

export class DepositsDaoCsgAdapter implements DepositsDao {
    constructor(
        private readonly ownAccount: OwnAccount,
        private readonly http: CsgDepositHttp,
    ) {}

    async list(accountId: number, pagination: Pagination): Promise<ListDepositsResponse> {
        this.ownAccount.verify(accountId);
        const { data } = await CsgErrorClassifier.guard(LIST_DEPOSITS, () => this.http.getActiveTrades());
        const page = PaginatorInMemory.paginate(data.deposits, pagination);
        return { ...page, items: page.items.map((deposit) => this.mapToDto(deposit)) };
    }

    private mapToDto(deposit: ActiveDeposit): DepositDto {
        const expiresAt = deposit.metadata.expires_at;
        return {
            depositId: deposit.id,
            itemId: deposit.item_id,
            marketHashName: deposit.item.market_name,
            coinValue: deposit.total_value,
            status: deposit.status,
            statusMessage: deposit.status_message ?? null,
            deadline: expiresAt === undefined ? null : new Date(expiresAt * MS_IN_SECOND).toISOString(),
        };
    }
}
