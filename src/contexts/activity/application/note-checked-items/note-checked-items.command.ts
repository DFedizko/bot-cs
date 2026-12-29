import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type NoteCheckedItemsProps = ActivityCommandProps & {
    count: number;
    latestName: string;
};

export class NoteCheckedItemsCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_note_checked_items";
    readonly count: number;
    readonly latestName: string;

    constructor(props: NoteCheckedItemsProps) {
        super(props);
        this.count = props.count;
        this.latestName = props.latestName;
    }
}
