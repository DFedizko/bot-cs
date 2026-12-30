import { identifier } from "@/packages/external/di/identifier";
import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { CatalogItemsDao } from "../../application/search-catalog-items/catalog-items.dao";
import type { SearchCatalogItemsQuery } from "../../application/search-catalog-items/search-catalog-items.query";
import type { SearchCatalogItemsResponse } from "../../application/search-catalog-items/search-catalog-items.response";
import type { ListCatalogItemWearsQuery } from "../../application/list-catalog-item-wears/list-catalog-item-wears.query";
import type { ListCatalogItemWearsResponse } from "../../application/list-catalog-item-wears/list-catalog-item-wears.response";
import type { CatalogItemWearsDao } from "../../application/list-catalog-item-wears/catalog-item-wears.dao";
import type { CatalogLookup } from "../../application/look-up-catalog-items/catalog-lookup";
import type { RarePatternLookup } from "../../application/look-up-rare-patterns/rare-pattern-lookup";
import type { CatalogSource } from "../../infrastructure/sources/catalog.source";
import type { CatalogItemsDaoMemoryCache } from "../../infrastructure/daos/catalog-items.dao.memory-cache";
import type { ByMykelCatalogHttp } from "../../infrastructure/http/bymykel/bymykel-catalog.http";
import type {
    SearchCatalogItemsHttpController,
    SearchCatalogItemsInput,
} from "../../infrastructure/controllers/search-catalog-items.http-controller";
import type {
    ListCatalogItemWearsHttpController,
    ListCatalogItemWearsInput,
} from "../../infrastructure/controllers/list-catalog-item-wears.http-controller";
import type { CatalogLoadingStartupController } from "../../infrastructure/controllers/catalog-loading.startup-controller";
import type { ByMykelSkinEntry } from "../../infrastructure/http/bymykel/types/bymykel-skin-entry";
import type { ByMykelItemEntry } from "../../infrastructure/http/bymykel/types/bymykel-item-entry";

export const BYMYKEL_HTTP_CLIENT = identifier<HttpClient>("ByMykelHttpClient");
export const BYMYKEL_CATALOG_HTTP = identifier<ByMykelCatalogHttp>("ByMykelCatalogHttp");
export const SKIN_ENTRY_VALIDATOR = identifier<Validator<ByMykelSkinEntry>>("SkinEntryValidator");
export const ITEM_ENTRY_VALIDATOR = identifier<Validator<ByMykelItemEntry>>("ItemEntryValidator");
export const CATALOG_SOURCE = identifier<CatalogSource>("CatalogSource");
export const CATALOG_CACHE = identifier<CatalogItemsDaoMemoryCache>("CatalogCache");
export const CATALOG_ITEMS_DAO = identifier<CatalogItemsDao>("CatalogItemsDao");
export const CATALOG_LOOKUP = identifier<CatalogLookup>("CatalogLookup");
export const RARE_PATTERN_LOOKUP = identifier<RarePatternLookup>("RarePatternLookup");

export const SEARCH_CATALOG_ITEMS_HANDLER =
    identifier<QueryHandler<SearchCatalogItemsQuery, SearchCatalogItemsResponse>>("SearchCatalogItemsHandler");

export const SEARCH_CATALOG_ITEMS_VALIDATOR =
    identifier<Validator<SearchCatalogItemsInput>>("SearchCatalogItemsValidator");
export const SEARCH_CATALOG_ITEMS_CONTROLLER = identifier<SearchCatalogItemsHttpController>(
    "SearchCatalogItemsHttpController",
);
export const CATALOG_LOADING_CONTROLLER = identifier<CatalogLoadingStartupController>("CatalogLoadingController");
export const CATALOG_ITEM_WEARS_DAO = identifier<CatalogItemWearsDao>("CatalogItemWearsDao");

export const ITEM_WEARS_HANDLER =
    identifier<QueryHandler<ListCatalogItemWearsQuery, ListCatalogItemWearsResponse>>("ListCatalogItemWearsHandler");
export const ITEM_WEARS_VALIDATOR = identifier<Validator<ListCatalogItemWearsInput>>("ListCatalogItemWearsValidator");
export const ITEM_WEARS_CONTROLLER = identifier<ListCatalogItemWearsHttpController>(
    "ListCatalogItemWearsHttpController",
);
