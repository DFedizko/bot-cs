import { Command } from "@/packages/building-blocks/command";

type CommandProps = {
    accountId: number;
    paused: boolean;
};

export class ToggleBiddingCommand extends Command {
    static readonly COMMAND_NAME = "toggle_bidding";
    public readonly accountId: number;
    public readonly paused: boolean;

    constructor(props: CommandProps) {
        super();
        this.accountId = props.accountId;
        this.paused = props.paused;
    }
}
