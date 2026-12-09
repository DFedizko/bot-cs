import { Command } from "@/packages/building-blocks/command";

export type RecordListingProps = {
    accountId: number;
    depositId: number;
    assetId: string;
    marketHashName: string;
    listedCents: number;
    at: number;
};

export class RecordListingCommand extends Command {
    static readonly COMMAND_NAME = "record_listing";
    readonly accountId: number;
    readonly depositId: number;
    readonly assetId: string;
    readonly marketHashName: string;
    readonly listedCents: number;
    readonly at: number;

    constructor(props: RecordListingProps) {
        super();
        this.accountId = props.accountId;
        this.depositId = props.depositId;
        this.assetId = props.assetId;
        this.marketHashName = props.marketHashName;
        this.listedCents = props.listedCents;
        this.at = props.at;
    }
}
