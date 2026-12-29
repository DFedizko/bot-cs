import type { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { BiddingPause } from "../domain/bidding-pause/bidding-pause";

export interface BiddingPauseRepository extends BiddingPauseRepository.FindByAccountId, BiddingPauseRepository.Save {}

export namespace BiddingPauseRepository {
    export interface FindByAccountId {
        findByAccountId(accountId: AccountId): BiddingPause;
    }

    export interface Save {
        save(accountId: AccountId, pause: BiddingPause): Promise<void>;
    }
}
