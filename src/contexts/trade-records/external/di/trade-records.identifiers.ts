import { identifier } from "@/packages/external/di/identifier";
import type { TradeRecordRepository } from "../../application/trade-record.repository";
import type { TradeRecordEventsDao } from "../../infrastructure/daos/trade-record-events.dao";
import type { TradeRecordsProjectionDao } from "../../infrastructure/daos/trade-records-projection.dao";
import type { TradeRecordEventMapper } from "../../infrastructure/persistence/trade-record-event.mapper";
import type { TradeRecordsProjectionRebuilder } from "../../infrastructure/projections/trade-records.projection-rebuilder";
import type { UpcasterRegistry } from "../../infrastructure/persistence/upcasting/upcaster-registry";

export const TRADE_RECORD_EVENTS_DAO = identifier<TradeRecordEventsDao>("TradeRecordEventsDao");
export const TRADE_RECORDS_PROJECTION_DAO = identifier<TradeRecordsProjectionDao>("TradeRecordsProjectionDao");
export const TRADE_RECORD_UPCASTERS = identifier<UpcasterRegistry>("TradeRecordUpcasters");
export const TRADE_RECORD_EVENT_MAPPER = identifier<TradeRecordEventMapper>("TradeRecordEventMapper");
export const TRADE_RECORD_REPOSITORY = identifier<TradeRecordRepository>("TradeRecordRepository");
export const TRADE_RECORDS_REBUILDER = identifier<TradeRecordsProjectionRebuilder>("TradeRecordsProjectionRebuilder");
