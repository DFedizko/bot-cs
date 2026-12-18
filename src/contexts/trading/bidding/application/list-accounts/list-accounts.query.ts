import { Query } from "@/packages/building-blocks/query";
import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { ListAccountsResponse } from "./list-accounts.response";

type QueryProps = {
    currency?: UserCurrency;
};

export class ListAccountsQuery extends Query<ListAccountsResponse> {
    static readonly QUERY_NAME = "list_accounts";
    readonly currency?: UserCurrency;

    constructor(props: QueryProps = {}) {
        super();
        this.currency = props.currency;
    }
}
