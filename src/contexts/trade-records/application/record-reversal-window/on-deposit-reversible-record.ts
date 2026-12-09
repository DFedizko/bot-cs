import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { RecordFactListener } from "../record-fact.listener";
import { RecordReversalWindowCommand } from "./record-reversal-window.command";

export class OnDepositReversibleRecord extends RecordFactListener<DepositReversibleEvent> {
    subscribedTo(): string {
        return DepositReversibleEvent.EVENT_NAME;
    }

    protected toCommand({ payload }: DepositReversibleEvent, at: number): RecordReversalWindowCommand {
        return new RecordReversalWindowCommand({
            depositId: payload.depositId,
            endsAt: payload.reversalWindowEndsAt,
            at,
        });
    }

    protected reportedAtOf({ payload }: DepositReversibleEvent): number | null {
        return payload.reportedAt;
    }
}
