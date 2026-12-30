import { sse } from "msw";
import { createMockActivityState } from "./create-mock-activity-state";
import { MOCK_AUCTION_MS, MOCK_AUCTION_SCRIPT } from "./mock-activity-script";
import type { MockActivityStep } from "./mock-activity-script";
import { MOCK_PASSING_ITEMS } from "./mock-passing-items";

type MockEntry = { kind: string; [field: string]: unknown };
type Send = (name: string, data: Record<string, unknown>) => void;

const HEARTBEAT_MS = 10_000;
const PASSING_ITEM_MS = 1_500;
const PASSING_MAX_CENTS = 10_000;
const FIRST_AUCTION_ID = 900_000_200;

const sendPassingItem = (send: Send, position: number, accountId: number) => {
    const { name, overMaxCents } = MOCK_PASSING_ITEMS[position % MOCK_PASSING_ITEMS.length];
    const at = Date.now();
    if (overMaxCents === 0) return send("seen", { kind: "seen", at, accountId, count: 1, latestName: name });
    send("rejected", {
        kind: "rejected",
        at,
        accountId,
        itemId: String(FIRST_AUCTION_ID - position),
        itemName: name,
        priceCents: PASSING_MAX_CENTS + overMaxCents,
        recommendedPriceCents: PASSING_MAX_CENTS,
        maxCents: PASSING_MAX_CENTS,
        overMaxCents,
        rule: { type: "percentage", value: "0" },
        isAuction: true,
        endsAt: null,
        details: null,
        seller: null,
    });
};

const toEntry = ({ kind, fields }: MockActivityStep, startedAt: number): MockEntry => {
    const { endsAfterMs, untilAfterMs, ...known } = fields;
    return {
        kind,
        ...known,
        endsAt: typeof endsAfterMs === "number" ? startedAt + endsAfterMs : null,
        until: typeof untilAfterMs === "number" ? startedAt + untilAfterMs : null,
    };
};

const playAuction = (send: Send, itemId: string, accountId: number) => {
    const startedAt = Date.now();
    MOCK_AUCTION_SCRIPT.forEach((step) =>
        setTimeout(
            () => send(step.kind, { ...toEntry(step, startedAt), at: Date.now(), itemId, accountId }),
            step.afterMs,
        ),
    );
};

export const createMockActivityHandler = (baseUrl: string) =>
    sse(`${baseUrl}/accounts/:accountId/activity`, ({ client, params }) => {
        const accountId = Number(params.accountId);
        const counts = { sent: 0, auctions: 0, passing: 0 };
        const send: Send = (event, data) => {
            counts.sent += 1;
            client.dispatchEvent(
                new MessageEvent(event, { data: JSON.stringify(data), lastEventId: `mock-${counts.sent}` }),
            );
        };
        const startAuction = () => {
            counts.auctions += 1;
            playAuction(send, String(FIRST_AUCTION_ID + counts.auctions), accountId);
        };
        const passItem = () => {
            counts.passing += 1;
            sendPassingItem(send, counts.passing, accountId);
        };
        send("state", createMockActivityState(Date.now()));
        startAuction();
        setInterval(startAuction, MOCK_AUCTION_MS);
        setInterval(passItem, PASSING_ITEM_MS);
        setInterval(() => send("heartbeat", { now: Date.now() }), HEARTBEAT_MS);
    });
