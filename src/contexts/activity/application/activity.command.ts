import { Command } from "@/packages/building-blocks/command";

export type ActivityCommandProps = { factKey: string; accountId: number; at: number };

export abstract class ActivityCommand extends Command {
    readonly factKey: string;
    readonly accountId: number;
    readonly at: number;

    constructor({ factKey, accountId, at }: ActivityCommandProps) {
        super();
        this.factKey = factKey;
        this.accountId = accountId;
        this.at = at;
    }
}
