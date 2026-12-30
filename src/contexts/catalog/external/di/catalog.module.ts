import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import { LOGGER, QUERY_HANDLER } from "@/packages/external/di/packages.identifiers";
import { HttpClientFetchAdapter } from "@/packages/external/http/client/http-client.fetch-adapter";
import { ValidatorZodAdapter } from "@/packages/external/validation/validator.zod-adapter";
import type { Logger } from "@/packages/application/logger";
import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { Validator } from "@/packages/infrastructure/validation/validator";
import type { CatalogSource } from "../../infrastructure/sources/catalog.source";
import type { CatalogItemWearsDao } from "../../application/list-catalog-item-wears/catalog-item-wears.dao";
import { ListCatalogItemWearsQueryHandler } from "../../application/list-catalog-item-wears/list-catalog-item-wears.query-handler";
import type { CatalogItemsDao } from "../../application/search-catalog-items/catalog-items.dao";
import { SearchCatalogItemsQueryHandler } from "../../application/search-catalog-items/search-catalog-items.query-handler";
import type { ByMykelCatalogHttp } from "../../infrastructure/http/bymykel/bymykel-catalog.http";
import type { ByMykelSkinEntry } from "../../infrastructure/http/bymykel/types/bymykel-skin-entry";
import { CatalogSourceByMykelAdapter } from "../../infrastructure/gateways/catalog-source.bymykel-adapter";
import { CatalogSourceByMykelSkinsAdapter } from "../../infrastructure/gateways/catalog-source.bymykel-skins-adapter";
import { CatalogSourceByMykelItemsAdapter } from "../../infrastructure/gateways/catalog-source.bymykel-items-adapter";
import type { CatalogFileSource } from "../../infrastructure/gateways/catalog-source.bymykel-file";
import type { ByMykelItemEntry } from "../../infrastructure/http/bymykel/types/bymykel-item-entry";
import { byMykelItemEntrySchema } from "../validation/bymykel-item-entry.schema";
import { CatalogItemsDaoMemoryCache } from "../../infrastructure/daos/catalog-items.dao.memory-cache";
import { RarePatternLookupInMemory } from "../../infrastructure/rare-patterns/rare-pattern-lookup.in-memory";
import { CatalogLoadingStartupController } from "../../infrastructure/controllers/catalog-loading.startup-controller";
import { ByMykelCatalogHttpAdapter } from "../http/bymykel/bymykel-catalog.http.adapter";
import { byMykelSkinEntrySchema } from "../validation/bymykel-skin-entry.schema";
import {
    BYMYKEL_HTTP_CLIENT,
    BYMYKEL_CATALOG_HTTP,
    CATALOG_CACHE,
    SKIN_ENTRY_VALIDATOR,
    ITEM_ENTRY_VALIDATOR,
    CATALOG_ITEMS_DAO,
    CATALOG_ITEM_WEARS_DAO,
    CATALOG_LOADING_CONTROLLER,
    CATALOG_LOOKUP,
    CATALOG_SOURCE,
    ITEM_WEARS_HANDLER,
    RARE_PATTERN_LOOKUP,
    SEARCH_CATALOG_ITEMS_HANDLER,
} from "./catalog.identifiers";

export class CatalogModule extends ContainerModule {
    constructor() {
        super((options) => CatalogModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        CatalogModule.bindSource(options);
        CatalogModule.bindStorage(options);
        CatalogModule.bindHandlers(options);
    }

    private static bindSource({ bind }: ContainerModuleLoadOptions): void {
        bind(BYMYKEL_HTTP_CLIENT)
            .toResolvedValue(() => new HttpClientFetchAdapter(ByMykelCatalogHttpAdapter.BASE_URL))
            .inSingletonScope();
        bind(BYMYKEL_CATALOG_HTTP)
            .toResolvedValue((client: HttpClient) => new ByMykelCatalogHttpAdapter(client), [BYMYKEL_HTTP_CLIENT])
            .inSingletonScope();
        bind(SKIN_ENTRY_VALIDATOR)
            .toResolvedValue(() => new ValidatorZodAdapter(byMykelSkinEntrySchema))
            .inSingletonScope();
        bind(ITEM_ENTRY_VALIDATOR)
            .toResolvedValue(() => new ValidatorZodAdapter(byMykelItemEntrySchema))
            .inSingletonScope();
        bind(CATALOG_SOURCE)
            .toResolvedValue(
                (
                    http: ByMykelCatalogHttp,
                    skins: Validator<ByMykelSkinEntry>,
                    items: Validator<ByMykelItemEntry>,
                    logger: Logger,
                ) => new CatalogSourceByMykelAdapter(CatalogModule.fileSources(http, skins, items, logger), logger),
                [BYMYKEL_CATALOG_HTTP, SKIN_ENTRY_VALIDATOR, ITEM_ENTRY_VALIDATOR, LOGGER],
            )
            .inSingletonScope();
    }

    private static fileSources(
        http: ByMykelCatalogHttp,
        skins: Validator<ByMykelSkinEntry>,
        items: Validator<ByMykelItemEntry>,
        logger: Logger,
    ): CatalogFileSource[] {
        const itemSources = CatalogSourceByMykelItemsAdapter.TYPES.map(
            (type) => new CatalogSourceByMykelItemsAdapter(type, http, items, logger),
        );
        return [new CatalogSourceByMykelSkinsAdapter(http, skins, logger), ...itemSources];
    }

    private static bindStorage({ bind }: ContainerModuleLoadOptions): void {
        bind(CATALOG_CACHE)
            .toResolvedValue(
                (source: CatalogSource, logger: Logger) => new CatalogItemsDaoMemoryCache(source, logger),
                [CATALOG_SOURCE, LOGGER],
            )
            .inSingletonScope();
        bind(CATALOG_ITEMS_DAO).toService(CATALOG_CACHE);
        bind(CATALOG_LOOKUP).toService(CATALOG_CACHE);
        bind(CATALOG_ITEM_WEARS_DAO).toService(CATALOG_CACHE);
        bind(RARE_PATTERN_LOOKUP).toConstantValue(new RarePatternLookupInMemory());
    }

    private static bindHandlers({ bind }: ContainerModuleLoadOptions): void {
        bind(SEARCH_CATALOG_ITEMS_HANDLER)
            .toResolvedValue((dao: CatalogItemsDao) => new SearchCatalogItemsQueryHandler(dao), [CATALOG_ITEMS_DAO])
            .inSingletonScope();
        bind(QUERY_HANDLER).toService(SEARCH_CATALOG_ITEMS_HANDLER);
        bind(ITEM_WEARS_HANDLER)
            .toResolvedValue(
                (dao: CatalogItemWearsDao) => new ListCatalogItemWearsQueryHandler(dao),
                [CATALOG_ITEM_WEARS_DAO],
            )
            .inSingletonScope();
        bind(QUERY_HANDLER).toService(ITEM_WEARS_HANDLER);
        bind(CATALOG_LOADING_CONTROLLER)
            .toResolvedValue(
                (cache: CatalogItemsDaoMemoryCache) => new CatalogLoadingStartupController(cache),
                [CATALOG_CACHE],
            )
            .inSingletonScope();
    }
}
