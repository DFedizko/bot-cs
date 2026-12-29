import {
    ChangeConnectionCommand,
    type ChangeConnectionProps,
} from "@/contexts/activity/application/change-connection/change-connection.command";
import { ChangePauseCommand } from "@/contexts/activity/application/change-pause/change-pause.command";
import {
    EndAuctionCommand,
    type EndAuctionProps,
} from "@/contexts/activity/application/end-auction/end-auction.command";
import {
    FollowAuctionCommand,
    type FollowAuctionProps,
} from "@/contexts/activity/application/follow-auction/follow-auction.command";
import { NoteCheckedItemsCommand } from "@/contexts/activity/application/note-checked-items/note-checked-items.command";
import {
    RecordBidAnswerCommand,
    type RecordBidAnswerProps,
} from "@/contexts/activity/application/record-bid-answer/record-bid-answer.command";
import {
    RecordDecisionCommand,
    type RecordDecisionProps,
} from "@/contexts/activity/application/record-decision/record-decision.command";
import {
    RecordPurchaseStepCommand,
    type RecordPurchaseStepProps,
} from "@/contexts/activity/application/record-purchase-step/record-purchase-step.command";
import {
    RecordSaleStepCommand,
    type RecordSaleStepProps,
} from "@/contexts/activity/application/record-sale-step/record-sale-step.command";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";

export const ACCOUNT_ID = 303119;
export const ITEM_ID = "item-9001";
export const ITEM_NAME = "AWP | Asiimov (Field-Tested)";
export const ENDS_AT = START_OF_TEST_MS + 180_000;
export const MAX_CENTS = 1_300;
export const OPENING_PRICE = 1_000;
export const RIVAL_BID = 1_010;
export const COUNTER_BID = 1_020;
export const RECOMMENDED_PRICE = 1_050;
export const AVAILABLE = 5;
export const SECOND = 1_000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const LATER = START_OF_TEST_MS + SECOND;

const happened = () => ({ factKey: crypto.randomUUID(), accountId: ACCOUNT_ID, at: START_OF_TEST_MS });

export const decided = (overrides: Partial<RecordDecisionProps> = {}): RecordDecisionCommand =>
    new RecordDecisionCommand({
        ...happened(),
        itemId: ITEM_ID,
        itemName: ITEM_NAME,
        verdict: "approved",
        priceCents: OPENING_PRICE,
        recommendedPriceCents: RECOMMENDED_PRICE,
        maxCents: MAX_CENTS,
        rule: { type: "value", value: MAX_CENTS },
        isAuction: true,
        endsAt: ENDS_AT,
        details: null,
        seller: null,
        ...overrides,
    });

export const placed = (priceCents: number, overrides: Partial<RecordBidAnswerProps> = {}): RecordBidAnswerCommand =>
    new RecordBidAnswerCommand({
        ...happened(),
        itemId: ITEM_ID,
        outcome: "placed",
        priceCents,
        isCounterBid: false,
        respondedInMs: null,
        refusal: null,
        availableCents: null,
        endsAt: ENDS_AT,
        ...overrides,
    });

export const refused = (overrides: Partial<RecordBidAnswerProps> = {}): RecordBidAnswerCommand =>
    placed(OPENING_PRICE, { outcome: "refused", refusal: "low_balance", availableCents: AVAILABLE, ...overrides });

export const followed = (
    leader: FollowAuctionProps["leader"],
    highestBidCents: number,
    overrides: Partial<FollowAuctionProps> = {},
): FollowAuctionCommand =>
    new FollowAuctionCommand({
        ...happened(),
        itemId: ITEM_ID,
        itemName: ITEM_NAME,
        leader,
        highestBidCents,
        numberOfBids: null,
        maxCents: MAX_CENTS,
        endsAt: ENDS_AT,
        ...overrides,
    });

export const ended = (
    outcome: EndAuctionProps["outcome"],
    overrides: Partial<EndAuctionProps> = {},
): EndAuctionCommand =>
    new EndAuctionCommand({
        ...happened(),
        itemId: ITEM_ID,
        outcome,
        priceCents: RIVAL_BID,
        maxCents: MAX_CENTS,
        ...overrides,
    });

export const purchase = (
    step: RecordPurchaseStepProps["step"],
    overrides: Partial<RecordPurchaseStepProps> = {},
): RecordPurchaseStepCommand =>
    new RecordPurchaseStepCommand({
        ...happened(),
        itemId: ITEM_ID,
        itemName: ITEM_NAME,
        step,
        priceCents: RIVAL_BID,
        ...overrides,
    });

export const sale = (
    step: RecordSaleStepProps["step"],
    overrides: Partial<RecordSaleStepProps> = {},
): RecordSaleStepCommand =>
    new RecordSaleStepCommand({
        ...happened(),
        itemId: ITEM_ID,
        itemName: ITEM_NAME,
        step,
        priceCents: RIVAL_BID,
        ...overrides,
    });

export const seen = (count: number, at = START_OF_TEST_MS): NoteCheckedItemsCommand =>
    new NoteCheckedItemsCommand({ ...happened(), at, count, latestName: "P250 | Sand Dune (Field-Tested)" });

export const connection = (
    isConnected: boolean,
    overrides: Partial<ChangeConnectionProps> = {},
): ChangeConnectionCommand => new ChangeConnectionCommand({ ...happened(), isConnected, attempt: null, ...overrides });

export const paused = (since: number | null = START_OF_TEST_MS): ChangePauseCommand =>
    new ChangePauseCommand({ ...happened(), paused: true, since });

export const resumed = (at = LATER): ChangePauseCommand =>
    new ChangePauseCommand({ ...happened(), at, paused: false, since: null });
