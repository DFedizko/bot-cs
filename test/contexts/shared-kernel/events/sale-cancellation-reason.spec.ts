import { SaleCancellationReason } from "@/contexts/shared-kernel/events/sale-cancellation-reason";

describe("SaleCancellationReason", () => {
    it("Should name every reason a sale offer is cancelled", () => {
        const reasons = Object.values(SaleCancellationReason);

        expect(reasons).toEqual<string[]>([
            "trade_cancelled_on_csg",
            "trade_timed_out_on_csg",
            "trade_no_longer_listed",
            "buyer_did_not_accept",
            "cancelled_by_unknown_party",
        ]);
    });
});
