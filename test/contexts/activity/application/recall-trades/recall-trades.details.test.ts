import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import type { PastTradeStep } from "@/contexts/activity/application/account-activity/account-activity";
import { RecallTradesCommand } from "@/contexts/activity/application/recall-trades/recall-trades.command";
import { TRADE_HISTORY } from "@/contexts/activity/external/di/activity.identifiers";
import { happen, snapshot } from "../__builders__/activity.builder";
import { ACCOUNT_ID, decided, LATER, purchase, sale } from "../__builders__/commands.builder";
import { details } from "../__builders__/details.builder";
import { pastStep } from "./__builders__/past-step.builder";

const RECALL = new RecallTradesCommand(ACCOUNT_ID);
const PURCHASE = "purchase-7001";
const RECORDED = details({ wearFloat: 0.2531, fadePercentage: 97.5 });
const LIVE = details({ wearFloat: 0.25, imageUrl: "https://images.test/live.png" });
const LISTED = pastStep({ factKey: "deposit:4:listed", step: "listed", details: RECORDED });
const CREDITED = pastStep({ factKey: "deposit:4:credited", step: "credited", details: RECORDED });

let container: Container;

const remember = (...steps: PastTradeStep[]): void => {
    jest.spyOn(container.get(TRADE_HISTORY), "listLatest").mockResolvedValue(steps);
};
const activity = () => snapshot(container).activity;

describe("RecallTradesCommandHandler and the details of an item", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should show the details of an item in progress", async () => {
        remember(LISTED);

        await happen(container, RECALL);

        expect(activity().skins).toMatchObject([{ step: "listed", details: RECORDED }]);
    });

    it("Should show the details of a finished item", async () => {
        remember(LISTED, CREDITED);

        await happen(container, RECALL);

        expect(activity().finished).toMatchObject([{ result: "credited", details: RECORDED }]);
    });

    it("Should learn the details of a sale that the live events already told", async () => {
        remember(LISTED);
        await happen(container, sale("listed", { factKey: LISTED.factKey }));

        await happen(container, RECALL);

        expect(activity().skins).toMatchObject([{ details: RECORDED }]);
    });

    it("Should learn the details of a finished sale that the live events already told", async () => {
        remember(CREDITED);
        await happen(container, sale("credited", { factKey: CREDITED.factKey }));

        await happen(container, RECALL);

        expect(activity().finished).toMatchObject([{ details: RECORDED }]);
    });

    it("Should keep what the marketplace told live, and learn only the rest", async () => {
        remember(pastStep({ factKey: "purchase:7001:opened", step: "bought", itemId: PURCHASE, details: RECORDED }));
        await happen(container, decided({ details: LIVE }), purchase("awaiting_offer", { alias: PURCHASE }));

        await happen(container, RECALL);

        expect(activity().skins).toMatchObject([{ details: { ...LIVE, fadePercentage: RECORDED.fadePercentage } }]);
    });

    it("Should keep the details of a recalled item when it finishes and is listed again", async () => {
        remember(LISTED);
        await happen(container, RECALL);

        await happen(container, sale("listing_cancelled"), sale("listed", { at: LATER }));

        expect(activity().skins).toMatchObject([{ step: "listed", details: RECORDED }]);
    });
});
