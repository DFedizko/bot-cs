import { Command } from "@/packages/building-blocks/command";
import type { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";

export type RecordPurchaseAttemptProps = {
    accountId: number;
    depositId: number;
    kind: PurchaseAttemptKind;
    valueCents: number;
    at: number;
};

export class RecordPurchaseAttemptCommand extends Command {
    static readonly COMMAND_NAME = "record_purchase_attempt";
    readonly accountId: number;
    readonly depositId: number;
    readonly kind: PurchaseAttemptKind;
    readonly valueCents: number;
    readonly at: number;

    constructor(props: RecordPurchaseAttemptProps) {
        super();
        this.accountId = props.accountId;
        this.depositId = props.depositId;
        this.kind = props.kind;
        this.valueCents = props.valueCents;
        this.at = props.at;
    }
}
