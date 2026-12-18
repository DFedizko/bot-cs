import type { ContainerModuleLoadOptions } from "inversify";
import { QUERY_HANDLER } from "@/packages/external/di/packages.identifiers";
import type { CatalogDetailsGateway } from "../../application/list-wanted-items/catalog-details.gateway";
import type { WantedItemsDao } from "../../application/list-wanted-items/wanted-items.dao";
import type { AccountsDao } from "../../application/list-accounts/accounts.dao";
import { ListWantedItemsQueryHandler } from "../../application/list-wanted-items/list-wanted-items.query-handler";
import { ListAccountsQueryHandler } from "../../application/list-accounts/list-accounts.query-handler";
import type { UserCurrencyConverter } from "../../application/user-currency.converter";
import type { CatalogLookup } from "@/contexts/catalog";
import { CATALOG_LOOKUP } from "@/contexts/catalog/external/di/catalog.identifiers";
import { CatalogDetailsGatewayAdapter } from "../../infrastructure/gateways/catalog-details.gateway.adapter";
import { WantedItemsDaoDrizzle } from "../daos/wanted-items.dao.drizzle";
import { DATABASE } from "@/packages/external/database/database.identifiers";
import type { DrizzleDatabase } from "@/packages/external/database/drizzle-database";
import { AccountsDaoInMemory } from "../../infrastructure/daos/accounts.dao.in-memory";
import { AccountBalanceLookupInMemory } from "../../infrastructure/daos/account-balance.lookup.in-memory";
import type { AccountStoreInMemory } from "../../infrastructure/stores/account.store.in-memory";
import {
    ACCOUNT_BALANCE_LOOKUP,
    ACCOUNT_STORE,
    ACCOUNTS_DAO,
    CATALOG_DETAILS_GATEWAY,
    LIST_ACCOUNTS_HANDLER,
    LIST_WANTED_ITEMS_HANDLER,
    USER_CURRENCY_CONVERTER,
    WANTED_ITEMS_DAO,
} from "./bidding.identifiers";

const QUERY_HANDLERS = [LIST_WANTED_ITEMS_HANDLER, LIST_ACCOUNTS_HANDLER];

const bindDaos = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(CATALOG_DETAILS_GATEWAY)
        .toResolvedValue((lookup: CatalogLookup) => new CatalogDetailsGatewayAdapter(lookup), [CATALOG_LOOKUP])
        .inSingletonScope();
    bind(WANTED_ITEMS_DAO)
        .toResolvedValue(
            (database: DrizzleDatabase, catalog: CatalogDetailsGateway) => new WantedItemsDaoDrizzle(database, catalog),
            [DATABASE, CATALOG_DETAILS_GATEWAY],
        )
        .inSingletonScope();
    bind(ACCOUNTS_DAO)
        .toResolvedValue((store: AccountStoreInMemory) => new AccountsDaoInMemory(store), [ACCOUNT_STORE])
        .inSingletonScope();
    bind(ACCOUNT_BALANCE_LOOKUP)
        .toResolvedValue((store: AccountStoreInMemory) => new AccountBalanceLookupInMemory(store), [ACCOUNT_STORE])
        .inSingletonScope();
};

const bindHandlers = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(LIST_WANTED_ITEMS_HANDLER)
        .toResolvedValue(
            (dao: WantedItemsDao, converter: UserCurrencyConverter) => new ListWantedItemsQueryHandler(dao, converter),
            [WANTED_ITEMS_DAO, USER_CURRENCY_CONVERTER],
        )
        .inSingletonScope();
    bind(LIST_ACCOUNTS_HANDLER)
        .toResolvedValue(
            (dao: AccountsDao, converter: UserCurrencyConverter) => new ListAccountsQueryHandler(dao, converter),
            [ACCOUNTS_DAO, USER_CURRENCY_CONVERTER],
        )
        .inSingletonScope();
    QUERY_HANDLERS.forEach((handler) => bind(QUERY_HANDLER).toService(handler));
};

export const bindBiddingQueries = (options: ContainerModuleLoadOptions): void => {
    bindDaos(options);
    bindHandlers(options);
};
