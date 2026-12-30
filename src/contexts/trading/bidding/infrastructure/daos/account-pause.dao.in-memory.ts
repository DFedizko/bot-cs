import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { BiddingPauseRepository } from "../../application/bidding-pause.repository";
import type { AccountPauseDao } from "../../application/read-bidding-pause/account-pause.dao";
import type { ReadBiddingPauseResponse } from "../../application/read-bidding-pause/read-bidding-pause.response";
import type { AccountStoreInMemory } from "../stores/account.store.in-memory";

export class AccountPauseDaoInMemory implements AccountPauseDao {
    constructor(
        private readonly accounts: AccountStoreInMemory,
        private readonly pauses: BiddingPauseRepository.FindByAccountId,
    ) {}

    async findByAccountId(accountId: number): Promise<ReadBiddingPauseResponse | undefined> {
        if (!this.accounts.find(accountId)) return undefined;
        const { paused, since } = this.pauses.findByAccountId(new AccountId(accountId)).getValue();
        return { paused, since };
    }
}
