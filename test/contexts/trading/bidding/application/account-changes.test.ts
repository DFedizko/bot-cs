import { AccountChanges } from "@/contexts/trading/bidding/application/account-changes";

const RESULT = "placed";
const FAILURE = "rejected";

let changes: AccountChanges;

describe("AccountChanges", () => {
    beforeEach(() => {
        changes = new AccountChanges();
    });

    it("Should tell nothing changed since a mark", () => {
        const mark = changes.mark();

        expect(changes.unchangedSince(mark)).toBe(true);
    });

    it("Should tell a change that started and ended after the mark", async () => {
        const mark = changes.mark();

        const result = await changes.during(async () => RESULT);

        expect([result, changes.unchangedSince(mark)]).toEqual([RESULT, false]);
    });

    it("Should tell a change still running, even one that started before the mark", () => {
        void changes.during(() => new Promise<void>(() => {}));

        const mark = changes.mark();

        expect(changes.unchangedSince(mark)).toBe(false);
    });

    it("Should be free again after a change that failed", async () => {
        await changes.during(() => Promise.reject(new Error(FAILURE))).catch(() => undefined);

        const mark = changes.mark();

        expect(changes.unchangedSince(mark)).toBe(true);
    });
});
