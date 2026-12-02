import * as delivery from "@/contexts/delivery";

describe("Delivery barrel", () => {
    it("Should export only the delivery events, never its commands", () => {
        const exported = Object.keys(delivery).sort();

        expect(exported).toEqual(
            [
                "DeliveryCancelledEvent",
                "DeliveryConfirmedEvent",
                "DeliveryDisputedEvent",
                "DeliveryFailedEvent",
                "DeliveryFailureReason",
                "DeliveryOfferNotFoundEvent",
                "DeliveryReceivedEvent",
                "DeliveryStartedEvent",
                "DeliveryStepFailedEvent",
                "ScamOffersFoundEvent",
                "TradeOfferAcceptedEvent",
                "TradeOfferCancelledEvent",
                "DeliveryTrackingStoppedEvent",
            ].sort(),
        );
    });
});
