import { Command } from "@/packages/building-blocks/command";

export class AnnounceDepositCreditCommand extends Command {
    static readonly COMMAND_NAME = "announce_deposit_credit";

    constructor(
        public readonly accountId: number,
        public readonly depositId: number,
        public readonly coinValue: number | null,
    ) {
        super();
    }
}
