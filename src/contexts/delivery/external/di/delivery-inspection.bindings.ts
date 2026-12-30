import type { ContainerModuleLoadOptions } from "inversify";
import type { CommandBus } from "@/packages/application/command-bus";
import type { EventBus } from "@/packages/application/event-bus";
import type { Logger } from "@/packages/application/logger";
import {
    ASYNC_EVENT_BUS,
    ASYNC_EVENT_LISTENER,
    COMMAND_BUS,
    COMMAND_HANDLER,
    LOGGER,
} from "@/packages/external/di/packages.identifiers";
import { InspectItemCommandHandler } from "../../application/inspect-item/inspect-item.command-handler";
import type { ItemInspectionGateway } from "../../application/inspect-item/item-inspection.gateway";
import { OnItemReceivedInspect } from "../../application/inspect-item/on-item-received-inspect";
import { OnTradeLockEndedInspect } from "../../application/inspect-item/on-trade-lock-ended-inspect";
import type { SteamCredentials } from "../../application/steam-credentials";
import { SteamItemInspectionAdapter } from "../../infrastructure/gateways/steam-item-inspection.adapter";
import type { SteamSessions } from "../../infrastructure/steam/steam-sessions";
import {
    INSPECT_ITEM_HANDLER,
    ITEM_INSPECTION,
    ON_LOCK_ENDED_INSPECT,
    ON_RECEIVED_INSPECT,
    STEAM_CREDENTIALS,
    STEAM_SESSIONS,
} from "./delivery.identifiers";

export const bindItemInspection = ({ bind }: ContainerModuleLoadOptions): void => {
    bind(ITEM_INSPECTION)
        .toResolvedValue(
            (sessions: SteamSessions, credentials: SteamCredentials) =>
                new SteamItemInspectionAdapter(sessions, credentials),
            [STEAM_SESSIONS, STEAM_CREDENTIALS],
        )
        .inSingletonScope();
    bind(INSPECT_ITEM_HANDLER)
        .toResolvedValue(
            (items: ItemInspectionGateway, bus: EventBus, logger: Logger) =>
                new InspectItemCommandHandler(items, bus, logger),
            [ITEM_INSPECTION, ASYNC_EVENT_BUS, LOGGER],
        )
        .inSingletonScope();
    bind(ON_RECEIVED_INSPECT)
        .toResolvedValue((bus: CommandBus) => new OnItemReceivedInspect(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(ON_LOCK_ENDED_INSPECT)
        .toResolvedValue((bus: CommandBus) => new OnTradeLockEndedInspect(bus), [COMMAND_BUS])
        .inSingletonScope();
    bind(COMMAND_HANDLER).toService(INSPECT_ITEM_HANDLER);
    bind(ASYNC_EVENT_LISTENER).toService(ON_RECEIVED_INSPECT);
    bind(ASYNC_EVENT_LISTENER).toService(ON_LOCK_ENDED_INSPECT);
};
