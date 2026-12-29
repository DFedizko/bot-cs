import { describe, expect, it } from "bun:test";
import { presentStateBuilder } from "@/features/auctions/__builders__/present-state.builder";
import { HOUR, NOW } from "@/features/auctions/__builders__/auction-times";
import { applyActivityMessage } from "@/features/auctions/model/activity/apply-activity-message";
import type { Connection } from "@/features/auctions/model/activity/present-state";
import { describeToday } from "@/features/auctions/model/live/describe-today";
import { timeUntilTomorrow } from "@/features/auctions/model/live/time-until-tomorrow";
import { toPageStatus } from "@/features/auctions/model/live/to-page-status";

const TOTALS = { won: 4, lost: 3, left: 2, sold: 1 };
const open = { status: "open" } as const;

const activityWith = (connection: Connection | null) =>
    applyActivityMessage(null, { name: "state", state: presentStateBuilder({ connection }) });

const online = activityWith({ isConnected: true, since: NOW, attempt: null });
const offline = activityWith({ isConnected: false, since: NOW, attempt: 2 });

describe("toPageStatus", () => {
    it("Should tell the page losing the bot from the bot losing the marketplace", () => {
        const lostBot = toPageStatus({ activity: offline, link: { status: "lost", since: NOW, attempt: 1 } });
        const lostMarketplace = toPageStatus({ activity: offline, link: open });

        expect(lostBot).toEqual({ kind: "lost", lost: "bot", since: NOW, attempt: 1 });
        expect(lostMarketplace).toEqual({ kind: "lost", lost: "marketplace", since: NOW, attempt: 2 });
    });

    it("Should still say the bot lost the marketplace while the tab comes back", () => {
        const status = toPageStatus({ activity: offline, link: { status: "returning", since: NOW } });

        expect(status).toMatchObject({ kind: "lost", lost: "marketplace" });
    });

    it("Should be connecting until the bot is known to be connected", () => {
        const kinds = [null, activityWith(null), online].map((activity) => toPageStatus({ activity, link: open }).kind);

        expect(kinds).toEqual(["connecting", "connecting", "live"]);
    });
});

describe("describeToday", () => {
    it("Should count what happened today", () => {
        const words = describeToday({ today: { ...TOTALS, lostAndLeftSince: NOW - 48 * HOUR } }, NOW);

        expect(words).toBe("Today: 4 won, 3 lost, 2 left, 1 sold");
    });

    it("Should say since when lost and left are counted after a restart", () => {
        const since = new Date(NOW).setHours(9, 5, 0, 0);

        const words = describeToday({ today: { ...TOTALS, lostAndLeftSince: since } }, NOW);

        expect(words).toBe("Today: 4 won, 3 lost, 2 left, 1 sold (lost and left since 09:05)");
    });
});

describe("timeUntilTomorrow", () => {
    it("Should wait for the person's midnight", () => {
        const wait = timeUntilTomorrow(new Date(2026, 5, 10, 23, 30).getTime());

        expect(wait).toBe(HOUR / 2);
    });
});
