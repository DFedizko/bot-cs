import { Query } from "@/packages/building-blocks/query";
import type { ListDepositsResponse } from "./list-deposits.response";

type QueryProps = {
    accountId: number;
    page?: number;
    pageSize?: number;
};

export class ListDepositsQuery extends Query<ListDepositsResponse> {
    static readonly QUERY_NAME = "list_deposits";
    readonly accountId: number;
    readonly page?: number;
    readonly pageSize?: number;

    constructor({ accountId, page, pageSize }: QueryProps) {
        super();
        this.accountId = accountId;
        this.page = page;
        this.pageSize = pageSize;
    }
}
