import { DepositStatus } from "@/contexts/trading/deposit/application/deposit-status";

const DOCUMENTED_STATUSES: number[] = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15];

describe("DepositStatus", () => {
    it("Should name every status CSGOEmpire documents for a trade", () => {
        const statuses: number[] = Object.values(DepositStatus).toSorted((a, b) => a - b);

        expect(statuses).toEqual(DOCUMENTED_STATUSES);
    });

    it("Should name the captured sale statuses as CSGOEmpire sends them", () => {
        const captured = [
            DepositStatus.PROCESSING,
            DepositStatus.SENDING,
            DepositStatus.CONFIRMING,
            DepositStatus.SENT,
        ];

        expect(captured).toEqual([2, 3, 4, 5]);
    });
});
