import type { ContainerModuleLoadOptions } from "inversify";
import { ASYNC_EVENT_LISTENER, COMMAND_BUS, LOGGER } from "@/packages/external/di/packages.identifiers";
import { SOCKET_METADATA_HTTP } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { SocketMetadataHttp } from "@/contexts/trading/shared/infrastructure/csgoempire/http/socket-metadata.http";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { AccountSnapshotGateway } from "../../application/synchronize-account/account-snapshot.gateway";
import { OnDepositCreditedSynchronizeAccount } from "../../application/synchronize-account/on-deposit-credited-synchronize-account";
import { AccountSnapshotGatewayCsgAdapter } from "../../infrastructure/gateways/account-snapshot.gateway.csg-adapter";
import { ACCOUNT_SNAPSHOT_GATEWAY, ON_DEPOSIT_CREDITED } from "./bidding.identifiers";

export const bindDepositCredits = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(ACCOUNT_SNAPSHOT_GATEWAY)
        .toResolvedValue(
            (http: SocketMetadataHttp) => new AccountSnapshotGatewayCsgAdapter(http),
            [SOCKET_METADATA_HTTP],
        )
        .inSingletonScope();
    bind(ON_DEPOSIT_CREDITED)
        .toResolvedValue(
            (snapshot: AccountSnapshotGateway, bus: CommandBus, logger: Logger) =>
                new OnDepositCreditedSynchronizeAccount(snapshot, bus, logger),
            [ACCOUNT_SNAPSHOT_GATEWAY, COMMAND_BUS, LOGGER],
        )
        .inSingletonScope();
    bind(ASYNC_EVENT_LISTENER).toService(ON_DEPOSIT_CREDITED);
};
