import type { Container } from "inversify";
import type { TradeRecord } from "@/contexts/trade-records/domain/trade-record/trade-record";
import {
    TRADE_RECORD_REPOSITORY,
    TRADE_RECORDS_PROJECTION_DAO,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";

export const saved = async (container: Container, record: TradeRecord): Promise<TradeRecord> => {
    await container.get(TRADE_RECORD_REPOSITORY).save(record);
    return record;
};

export const projectionOf = async (container: Container) => container.get(TRADE_RECORDS_PROJECTION_DAO).readAll();
