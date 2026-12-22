import type { ContainerModuleLoadOptions } from "inversify";
import {
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    COMMAND_DISPATCHER,
    COMMAND_HANDLER,
    ENV,
    EVENT_BUS,
    EVENT_LISTENER,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import { SOCKET_METADATA_HTTP } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { SocketMetadataHttp } from "@/contexts/trading/shared/infrastructure/csgoempire/http/socket-metadata.http";
import type { CommandBus } from "@/packages/application/command-bus";
import type { Logger } from "@/packages/application/logger";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import type { Timer } from "@/packages/infrastructure/deferred-command/timer";
import { AccountChanges } from "../../application/account-changes";
import type { AccountRepository } from "../../application/account.repository";
import { OnAuctionCancelledReleaseReservation } from "../../application/settle-reservation/on-auction-cancelled-release-reservation";
import { OnPurchaseEndedSettleReservation } from "../../application/settle-reservation/on-purchase-ended-settle-reservation";
import { SettleReservationCommandHandler } from "../../application/settle-reservation/settle-reservation.command-handler";
import { OnOutbidMissedResumeParticipations } from "../../application/resume-participations/on-outbid-missed-resume-participations";
import { AccountSynchronizer } from "../../application/synchronize-account/account.synchronizer";
import { OnDepositCreditedSynchronizeAccount } from "../../application/synchronize-account/on-deposit-credited-synchronize-account";
import { ResynchronizeAccountCommandHandler } from "../../application/synchronize-account/resynchronize-account.command-handler";
import { SynchronizeAccountCommandHandler } from "../../application/synchronize-account/synchronize-account.command-handler";
import { AccountSyncStartup } from "../../infrastructure/controllers/account-sync.startup";
import { AccountSnapshotGatewayCsgAdapter } from "../../infrastructure/gateways/account-snapshot.gateway.csg-adapter";
import {
    ACCOUNT_CHANGES,
    ACCOUNT_REPOSITORY,
    ACCOUNT_SNAPSHOT_GATEWAY,
    ACCOUNT_SYNC_STARTUP,
    ACCOUNT_SYNCHRONIZER,
    ACTIVE_TRADES_GATEWAY,
    AUCTION_GATEWAY,
    AUCTION_PARTICIPATION_REPO,
    BIDDING_CLOCK,
    BIDDING_TIMER,
    ON_AUCTION_CANCELLED,
    ON_DEPOSIT_CREDITED,
    ON_OUTBID_MISSED,
    ON_PURCHASE_ENDED_SETTLE,
    RESYNC_ACCOUNT_HANDLER,
    SETTLE_RESERVATION_HANDLER,
    SYNC_ACCOUNT_HANDLER,
} from "./bidding.identifiers";

const createSynchronizer = (...deps: ConstructorParameters<typeof AccountSynchronizer>) =>
    new AccountSynchronizer(...deps);
const createResync = (...deps: ConstructorParameters<typeof ResynchronizeAccountCommandHandler>) =>
    new ResynchronizeAccountCommandHandler(...deps);

const bindSynchronization = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(ACCOUNT_CHANGES)
        .toResolvedValue(() => new AccountChanges())
        .inSingletonScope();
    bind(ACCOUNT_SNAPSHOT_GATEWAY)
        .toResolvedValue(
            (http: SocketMetadataHttp) => new AccountSnapshotGatewayCsgAdapter(http),
            [SOCKET_METADATA_HTTP],
        )
        .inSingletonScope();
    bind(ACCOUNT_SYNCHRONIZER)
        .toResolvedValue(createSynchronizer, [
            AUCTION_GATEWAY,
            ACTIVE_TRADES_GATEWAY,
            ACCOUNT_REPOSITORY,
            ACCOUNT_CHANGES,
            LOGGER,
        ])
        .inSingletonScope();
    bind(ACCOUNT_SYNC_STARTUP)
        .toResolvedValue(
            (dispatcher: CommandDispatcher, timer: Timer, env: AppEnv) =>
                new AccountSyncStartup(dispatcher, timer, env.ACCOUNT_SYNC_INTERVAL_SECONDS),
            [COMMAND_DISPATCHER, BIDDING_TIMER, ENV],
        )
        .inSingletonScope();
};

const bindHandlers = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(SYNC_ACCOUNT_HANDLER)
        .toResolvedValue(
            (synchronizer: AccountSynchronizer) => new SynchronizeAccountCommandHandler(synchronizer),
            [ACCOUNT_SYNCHRONIZER],
        )
        .inSingletonScope();
    bind(RESYNC_ACCOUNT_HANDLER)
        .toResolvedValue(createResync, [
            ACCOUNT_SNAPSHOT_GATEWAY,
            ACCOUNT_SYNCHRONIZER,
            ACCOUNT_REPOSITORY,
            AUCTION_PARTICIPATION_REPO,
            ACCOUNT_CHANGES,
            EVENT_BUS,
            BIDDING_CLOCK,
            LOGGER,
        ])
        .inSingletonScope();
    bind(SETTLE_RESERVATION_HANDLER)
        .toResolvedValue(
            (accounts: AccountRepository, changes: AccountChanges, logger: Logger) =>
                new SettleReservationCommandHandler(accounts, changes, logger),
            [ACCOUNT_REPOSITORY, ACCOUNT_CHANGES, LOGGER],
        )
        .inSingletonScope();
    [SYNC_ACCOUNT_HANDLER, RESYNC_ACCOUNT_HANDLER, SETTLE_RESERVATION_HANDLER].forEach((handler) =>
        bind(COMMAND_HANDLER).toService(handler),
    );
};

const bindListeners = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(ON_DEPOSIT_CREDITED)
        .toResolvedValue((bus: CommandBus) => new OnDepositCreditedSynchronizeAccount(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ON_PURCHASE_ENDED_SETTLE)
        .toResolvedValue((bus: CommandBus) => new OnPurchaseEndedSettleReservation(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ON_AUCTION_CANCELLED)
        .toResolvedValue((bus: CommandBus) => new OnAuctionCancelledReleaseReservation(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ASYNC_EVENT_LISTENER).toService(ON_DEPOSIT_CREDITED);
    bind(ASYNC_EVENT_LISTENER).toService(ON_PURCHASE_ENDED_SETTLE);
    bind(ON_OUTBID_MISSED)
        .toResolvedValue((bus: CommandBus) => new OnOutbidMissedResumeParticipations(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(EVENT_LISTENER).toService(ON_AUCTION_CANCELLED);
    bind(EVENT_LISTENER).toService(ON_OUTBID_MISSED);
};

export const bindAccountBalance = (options: ContainerModuleLoadOptions): void => {
    bindSynchronization(options);
    bindHandlers(options);
    bindListeners(options);
};
