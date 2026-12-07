import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { withDefaultPage } from "@/packages/building-blocks/pagination";
import { ListDepositsQuery } from "./list-deposits.query";
import type { ListDepositsResponse } from "./list-deposits.response";
import type { DepositsDao } from "./deposits.dao";

export class ListDepositsQueryHandler implements QueryHandler<ListDepositsQuery, ListDepositsResponse> {
    constructor(private readonly dao: DepositsDao) {}

    subscribedTo(): string {
        return ListDepositsQuery.QUERY_NAME;
    }

    handle({ accountId, page, pageSize }: ListDepositsQuery): Promise<ListDepositsResponse> {
        return this.dao.list(accountId, withDefaultPage({ page, pageSize }));
    }
}
