import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type ChangePauseProps = ActivityCommandProps & {
    paused: boolean;
    since: number | null;
};

export class ChangePauseCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_change_pause";
    readonly paused: boolean;
    readonly since: number | null;

    constructor(props: ChangePauseProps) {
        super(props);
        this.paused = props.paused;
        this.since = props.since;
    }
}
