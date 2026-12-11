import { Fact } from "@/packages/building-blocks/fact";

export class FactKeys {
    static ofPurchase(purchaseId: number, step: string, at: number): Fact {
        return Fact.of({ key: `purchase:${purchaseId}:${step}`, at });
    }

    static ofDeposit(depositId: number, step: string, at: number): Fact {
        return Fact.of({ key: `deposit:${depositId}:${step}`, at });
    }

    static ofRecord(tradeRecordId: string, step: string, at: number): Fact {
        return Fact.of({ key: `record:${tradeRecordId}:${step}:${at}`, at });
    }
}
