import type { ContainerModuleLoadOptions } from "inversify";
import type { DeliveryStep } from "@/contexts/shared-kernel/events/delivery-progressed.event";
import type { EventBus } from "@/packages/application/event-bus";
import { ASYNC_EVENT_BUS, ASYNC_EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import { OnDeliveryChangedAnnounceProgress } from "../../application/announce-delivery-progress/on-delivery-changed-announce-progress";
import { DeliveryDisputedEvent } from "../../domain/delivery/events/delivery-disputed.event";
import { DeliveryFailedEvent } from "../../domain/delivery/events/delivery-failed.event";
import { TradeOfferAcceptedEvent } from "../../domain/delivery/events/trade-offer-accepted.event";

const ANNOUNCED_STEPS: ReadonlyArray<[eventName: string, step: DeliveryStep]> = [
    [TradeOfferAcceptedEvent.EVENT_NAME, "offer_accepted"],
    [DeliveryDisputedEvent.EVENT_NAME, "disputed"],
    [DeliveryFailedEvent.EVENT_NAME, "failed"],
];

export const bindDeliveryProgress = ({ bind }: ContainerModuleLoadOptions): void =>
    ANNOUNCED_STEPS.forEach(([eventName, step]) =>
        bind(ASYNC_EVENT_LISTENER)
            .toResolvedValue(
                (bus: EventBus) => new OnDeliveryChangedAnnounceProgress(eventName, step, bus),
                [ASYNC_EVENT_BUS],
            )
            .inSingletonScope(),
    );
