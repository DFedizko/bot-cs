import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ACCOUNT_SNAPSHOT_GATEWAY } from "@/contexts/trading/bidding/external/di/bidding.identifiers";

let container: Container;

describe("AccountSnapshotGatewayCsgAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should read the account's id, name and balance from CSGOEmpire", async () => {
        const snapshot = await container.get(ACCOUNT_SNAPSHOT_GATEWAY).current();

        expect(snapshot).toEqual({ accountId: 12345678, name: "example_user", balance: 0 });
    });
});
