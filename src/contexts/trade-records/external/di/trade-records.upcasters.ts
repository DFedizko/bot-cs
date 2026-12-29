import type { EventUpcaster } from "@/packages/infrastructure/event-sourcing/event-upcaster";
import { OpenedReferencePriceUpcaster } from "../../infrastructure/persistence/upcasters/opened-reference-price.upcaster";

export const TRADE_RECORD_EVENT_UPCASTERS: readonly EventUpcaster[] = [new OpenedReferencePriceUpcaster()];
