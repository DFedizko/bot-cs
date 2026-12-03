import { Query } from "@/packages/building-blocks/query";
import type { ListCatalogItemWearsResponse } from "./list-catalog-item-wears.response";

type QueryProps = {
    marketHashName: string;
};

export class ListCatalogItemWearsQuery extends Query<ListCatalogItemWearsResponse> {
    static readonly QUERY_NAME = "list_catalog_item_wears";
    readonly marketHashName: string;

    constructor(props: QueryProps) {
        super();
        this.marketHashName = props.marketHashName;
    }
}
