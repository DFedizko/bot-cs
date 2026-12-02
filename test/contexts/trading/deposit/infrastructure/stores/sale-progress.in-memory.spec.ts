import { SaleProgressInMemory } from "@/contexts/trading/deposit/infrastructure/stores/sale-progress.in-memory";

const DEPOSIT_ID = 291452362;
const OTHER_DEPOSIT_ID = 292732111;
const TRADE_OFFER_ID = "22342312";
const TIMED_OUT_ALERT = "291452362:timed-out";
const DISPUTED_ALERT = "291452362:disputed";

describe("SaleProgressInMemory", () => {
    describe("claimSale", () => {
        it("Should let the first claim of a deposit's sale through", () => {
            const progress = new SaleProgressInMemory();

            const claimed = progress.claimSale(DEPOSIT_ID);

            expect(claimed).toBe(true);
        });

        it("Should refuse a second claim of the same sale", () => {
            const progress = new SaleProgressInMemory();
            progress.claimSale(DEPOSIT_ID);

            const claimed = progress.claimSale(DEPOSIT_ID);

            expect(claimed).toBe(false);
        });

        it("Should let another deposit's sale be claimed", () => {
            const progress = new SaleProgressInMemory();
            progress.claimSale(DEPOSIT_ID);

            const claimed = progress.claimSale(OTHER_DEPOSIT_ID);

            expect(claimed).toBe(true);
        });

        it("Should let a released sale be claimed again", () => {
            const progress = new SaleProgressInMemory();
            progress.claimSale(DEPOSIT_ID);
            progress.releaseSale(DEPOSIT_ID);

            const claimed = progress.claimSale(DEPOSIT_ID);

            expect(claimed).toBe(true);
        });
    });

    describe("sent offers", () => {
        it("Should remember the offer sent for a deposit", () => {
            const progress = new SaleProgressInMemory();
            progress.recordOfferSent(DEPOSIT_ID, TRADE_OFFER_ID);

            const offer = progress.sentOfferOf(DEPOSIT_ID);

            expect(offer).toBe(TRADE_OFFER_ID);
        });

        it("Should know no offer for a deposit nothing was sent for", () => {
            const progress = new SaleProgressInMemory();

            const offer = progress.sentOfferOf(DEPOSIT_ID);

            expect(offer).toBeUndefined();
        });
    });

    describe("claimMarking", () => {
        it("Should refuse to mark a deposit twice", () => {
            const progress = new SaleProgressInMemory();
            progress.claimMarking(DEPOSIT_ID);

            const claimed = progress.claimMarking(DEPOSIT_ID);

            expect(claimed).toBe(false);
        });

        it("Should let a released marking be claimed again", () => {
            const progress = new SaleProgressInMemory();
            progress.claimMarking(DEPOSIT_ID);
            progress.releaseMarking(DEPOSIT_ID);

            const claimed = progress.claimMarking(DEPOSIT_ID);

            expect(claimed).toBe(true);
        });
    });

    describe("claimCredit", () => {
        it("Should refuse to announce a credit twice", () => {
            const progress = new SaleProgressInMemory();
            progress.claimCredit(DEPOSIT_ID);

            const claimed = progress.claimCredit(DEPOSIT_ID);

            expect(claimed).toBe(false);
        });

        it("Should let a released credit be claimed again", () => {
            const progress = new SaleProgressInMemory();
            progress.claimCredit(DEPOSIT_ID);
            progress.releaseCredit(DEPOSIT_ID);

            const claimed = progress.claimCredit(DEPOSIT_ID);

            expect(claimed).toBe(true);
        });
    });

    describe("claimAlert", () => {
        it("Should refuse to raise the same alert twice", () => {
            const progress = new SaleProgressInMemory();
            progress.claimAlert(TIMED_OUT_ALERT);

            const claimed = progress.claimAlert(TIMED_OUT_ALERT);

            expect(claimed).toBe(false);
        });

        it("Should raise another alert", () => {
            const progress = new SaleProgressInMemory();
            progress.claimAlert(TIMED_OUT_ALERT);

            const claimed = progress.claimAlert(DISPUTED_ALERT);

            expect(claimed).toBe(true);
        });
    });
});
