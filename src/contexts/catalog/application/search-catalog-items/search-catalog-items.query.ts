import { Query } from "@/packages/building-blocks/query";
import type { SearchCatalogItemsResponse } from "./search-catalog-items.response";

type QueryProps = {
    text: string;
    page?: number;
    pageSize?: number;
};

export class SearchCatalogItemsQuery extends Query<SearchCatalogItemsResponse> {
    static readonly QUERY_NAME = "search_catalog_items";
    static readonly MIN_TEXT_LENGTH = 2;
    readonly text: string;
    readonly page?: number;
    readonly pageSize?: number;

    constructor(props: QueryProps) {
        super();
        this.text = props.text;
        this.page = props.page;
        this.pageSize = props.pageSize;
    }
}
