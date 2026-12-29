import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type ChangeConnectionProps = ActivityCommandProps & {
    isConnected: boolean;
    attempt: number | null;
};

export class ChangeConnectionCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_change_connection";
    readonly isConnected: boolean;
    readonly attempt: number | null;

    constructor(props: ChangeConnectionProps) {
        super(props);
        this.isConnected = props.isConnected;
        this.attempt = props.attempt;
    }
}
