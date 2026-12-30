import type { EventUpcaster } from "@/packages/infrastructure/event-sourcing/event-upcaster";
import { TradeRecordListedEvent } from "../../domain/trade-record/events/trade-record-listed.event";
import { TradeRecordReceivedEvent } from "../../domain/trade-record/events/trade-record-received.event";
import { TradeRecordRelistedEvent } from "../../domain/trade-record/events/trade-record-relisted.event";
import { TradeRecordSoldEvent } from "../../domain/trade-record/events/trade-record-sold.event";
import { OpenedReferencePriceUpcaster } from "../../infrastructure/persistence/upcasters/opened-reference-price.upcaster";
import { UnknownFieldUpcaster } from "../../infrastructure/persistence/upcasters/unknown-field.upcaster";

const LISTED_REFERENCE = "listedReferenceCents";
const SALE_REFERENCE = "saleReferenceCents";
const STEAM_OFFER = "steamOfferId";

export const TRADE_RECORD_EVENT_UPCASTERS: readonly EventUpcaster[] = [
    new OpenedReferencePriceUpcaster(),
    new UnknownFieldUpcaster(TradeRecordReceivedEvent.EVENT_NAME, STEAM_OFFER),
    new UnknownFieldUpcaster(TradeRecordListedEvent.EVENT_NAME, LISTED_REFERENCE),
    new UnknownFieldUpcaster(TradeRecordRelistedEvent.EVENT_NAME, LISTED_REFERENCE),
    new UnknownFieldUpcaster(TradeRecordSoldEvent.EVENT_NAME, SALE_REFERENCE),
];
