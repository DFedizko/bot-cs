import { DepositReversibleEvent } from "@/contexts/shared-kernel/events/deposit-reversible.event";
import { DeferredCommandListener } from "@/packages/application/deferred-command.listener";
import { RecordReversalWindowCommand } from "./record-reversal-window.command";

export class OnDepositReversibleRecord extends DeferredCommandListener<DepositReversibleEvent> {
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

    protected happenedAtOf({ payload }: DepositReversibleEvent): number | null {
        return payload.reportedAt;
    }
}
