import type { ContainerModuleLoadOptions } from "inversify";
import { QUERY_HANDLER } from "@/packages/external/di/packages.identifiers";
import type { OwnAccount } from "../../application/own-account";
import type { DepositsDao } from "../../application/list-deposits/deposits.dao";
import type { InventoryDao } from "../../application/list-inventory/inventory.dao";
import { ListDepositsQueryHandler } from "../../application/list-deposits/list-deposits.query-handler";
import { ListInventoryQueryHandler } from "../../application/list-inventory/list-inventory.query-handler";
import type { CsgDepositHttp } from "../../infrastructure/http/csgoempire/csg-deposit.http";
import { DepositsDaoCsgAdapter } from "../../infrastructure/daos/deposits.dao.csg-adapter";
import { InventoryDaoCsgAdapter } from "../../infrastructure/daos/inventory.dao.csg-adapter";
import {
    CSG_DEPOSIT_HTTP,
    DEPOSITS_DAO,
    INVENTORY_DAO,
    LIST_DEPOSITS_HANDLER,
    LIST_INVENTORY_HANDLER,
    OWN_ACCOUNT,
} from "./deposit.identifiers";

const QUERY_HANDLERS = [LIST_DEPOSITS_HANDLER, LIST_INVENTORY_HANDLER];

export const bindDepositQueries = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(DEPOSITS_DAO)
        .toResolvedValue(
            (account: OwnAccount, http: CsgDepositHttp) => new DepositsDaoCsgAdapter(account, http),
            [OWN_ACCOUNT, CSG_DEPOSIT_HTTP],
        )
        .inSingletonScope();
    bind(INVENTORY_DAO)
        .toResolvedValue(
            (account: OwnAccount, http: CsgDepositHttp) => new InventoryDaoCsgAdapter(account, http),
            [OWN_ACCOUNT, CSG_DEPOSIT_HTTP],
        )
        .inSingletonScope();
    bind(LIST_DEPOSITS_HANDLER)
        .toResolvedValue((dao: DepositsDao) => new ListDepositsQueryHandler(dao), [DEPOSITS_DAO])
        .inSingletonScope();
    bind(LIST_INVENTORY_HANDLER)
        .toResolvedValue((dao: InventoryDao) => new ListInventoryQueryHandler(dao), [INVENTORY_DAO])
        .inSingletonScope();
    QUERY_HANDLERS.forEach((handler) => bind(QUERY_HANDLER).toService(handler));
};
