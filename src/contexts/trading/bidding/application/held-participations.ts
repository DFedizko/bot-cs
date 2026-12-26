import type { AuctionParticipation } from "../domain/auction-participation/auction-participation";

export interface HeldParticipations {
    hold(participation: AuctionParticipation): void;
    isHeld(auctionId: number): boolean;
    release(auctionId: number): void;
}
