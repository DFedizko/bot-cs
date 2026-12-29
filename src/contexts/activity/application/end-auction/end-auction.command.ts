import type { AuctionEnding } from "../account-activity/skin-step";
import { ActivityCommand, type ActivityCommandProps } from "../activity.command";

export type EndAuctionProps = ActivityCommandProps & {
    itemId: string;
    outcome: AuctionEnding;
    priceCents: number | null;
    maxCents: number;
};

export class EndAuctionCommand extends ActivityCommand {
    static override readonly COMMAND_NAME = "activity_end_auction";
    readonly itemId: string;
    readonly outcome: AuctionEnding;
    readonly priceCents: number | null;
    readonly maxCents: number;

    constructor(props: EndAuctionProps) {
        super(props);
        this.itemId = props.itemId;
        this.outcome = props.outcome;
        this.priceCents = props.priceCents;
        this.maxCents = props.maxCents;
    }
}
