import { SaleProgressInMemory } from "@/contexts/trading/deposit/infrastructure/stores/sale-progress.in-memory";

const DEPOSIT_ID = 291452362;
const OTHER_DEPOSIT_ID = 292732111;
const TRADE_OFFER_ID = "22342312";
const OFFER_ID = TRADE_OFFER_ID;
const OTHER_OFFER_ID = "22342999";
const TIMED_OUT_ALERT = "291452362:timed-out";
const DISPUTED_ALERT = "291452362:disputed";
const NOW = 1_740_000_000_000;
const HOLD_MS = 120_000;
const HOLD = { now: NOW, holdUntil: NOW + HOLD_MS };

describe("SaleProgressInMemory", () => {
    describe("claimSale", () => {
        it("Should let the first claim of a deposit's sale through", () => {
            const progress = new SaleProgressInMemory();

            const claimed = progress.claimSale(DEPOSIT_ID, HOLD);

            expect(claimed).toBe(true);
        });

        it("Should refuse a second claim of the same sale", () => {
            const progress = new SaleProgressInMemory();
            progress.claimSale(DEPOSIT_ID, HOLD);

            const claimed = progress.claimSale(DEPOSIT_ID, HOLD);

            expect(claimed).toBe(false);
        });

        it("Should let another deposit's sale be claimed", () => {
            const progress = new SaleProgressInMemory();
            progress.claimSale(DEPOSIT_ID, HOLD);

            const claimed = progress.claimSale(OTHER_DEPOSIT_ID, HOLD);

            expect(claimed).toBe(true);
        });

        it("Should let a released sale be claimed again", () => {
            const progress = new SaleProgressInMemory();
            progress.claimSale(DEPOSIT_ID, HOLD);
            progress.releaseSale(DEPOSIT_ID);

            const claimed = progress.claimSale(DEPOSIT_ID, HOLD);

            expect(claimed).toBe(true);
        });
    });

    describe("a sale's hold", () => {
        it("Should refuse a claim before the hold ends", () => {
            const progress = new SaleProgressInMemory();
            progress.claimSale(DEPOSIT_ID, HOLD);

            const claimed = progress.claimSale(DEPOSIT_ID, {
                now: HOLD.holdUntil - 1,
                holdUntil: HOLD.holdUntil + HOLD_MS,
            });

            expect(claimed).toBe(false);
        });

        it("Should let the sale be claimed again once the hold ends", () => {
            const progress = new SaleProgressInMemory();
            progress.claimSale(DEPOSIT_ID, HOLD);

            const claimed = progress.claimSale(DEPOSIT_ID, {
                now: HOLD.holdUntil,
                holdUntil: HOLD.holdUntil + HOLD_MS,
            });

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
            progress.claimMarking(DEPOSIT_ID, OFFER_ID);

            const claimed = progress.claimMarking(DEPOSIT_ID, OFFER_ID);

            expect(claimed).toBe(false);
        });

        it("Should let a deposit be marked again for another offer", () => {
            const progress = new SaleProgressInMemory();
            progress.claimMarking(DEPOSIT_ID, OFFER_ID);

            const claimed = progress.claimMarking(DEPOSIT_ID, OTHER_OFFER_ID);

            expect(claimed).toBe(true);
        });

        it("Should let a released marking be claimed again", () => {
            const progress = new SaleProgressInMemory();
            progress.claimMarking(DEPOSIT_ID, OFFER_ID);
            progress.releaseMarking(DEPOSIT_ID, OFFER_ID);

            const claimed = progress.claimMarking(DEPOSIT_ID, OFFER_ID);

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
