import type { RivalBid } from "./track-auction-update/rival-bid.answerer";

type Flight = { bidValue: number; rival?: RivalBid };

export class BidsInFlight {
    private readonly flights = new Map<number, Flight>();

    send(auctionId: number, bidValue: number): void {
        const rival = this.flights.get(auctionId)?.rival;
        this.flights.set(auctionId, { bidValue, rival: rival && rival.value >= bidValue ? rival : undefined });
    }

    hold(rival: RivalBid): boolean {
        const flight = this.flights.get(rival.auctionId);
        if (!flight) return false;
        if (rival.value >= (flight.rival?.value ?? flight.bidValue)) flight.rival = rival;
        return true;
    }

    land(auctionId: number): RivalBid | undefined {
        const rival = this.flights.get(auctionId)?.rival;
        this.flights.delete(auctionId);
        return rival;
    }
}
