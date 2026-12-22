import { Command } from "@/packages/building-blocks/command";

export type RecordAboveRecommendedProps = {
    purchaseId: number;
    aboveRecommendedBps: number;
    at: number;
};

export class RecordAboveRecommendedCommand extends Command {
    static readonly COMMAND_NAME = "record_above_recommended";
    readonly purchaseId: number;
    readonly aboveRecommendedBps: number;
    readonly at: number;

    constructor(props: RecordAboveRecommendedProps) {
        super();
        this.purchaseId = props.purchaseId;
        this.aboveRecommendedBps = props.aboveRecommendedBps;
        this.at = props.at;
    }
}
