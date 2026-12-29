import type { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { Logger } from "@/packages/application/logger";
import type { BiddingPauseRepository } from "../../application/bidding-pause.repository";
import { BIDDING_LOG_EVENTS } from "../../application/bidding.log-events";
import { BiddingPause } from "../../domain/bidding-pause/bidding-pause";
import type { BiddingPauseDao } from "../daos/bidding-pause.dao";

const BIDDING_ALERT = "bidding";

export class BiddingPauseRepositoryCached implements BiddingPauseRepository {
    private readonly byAccount = new Map<number, BiddingPause>();
    private unlisted = BiddingPause.none();

    constructor(
        private readonly dao: BiddingPauseDao,
        private readonly logger: Logger,
    ) {}

    async load(): Promise<void> {
        try {
            const rows = await this.dao.findAll();
            rows.forEach(({ accountId, pausedAt }) => this.byAccount.set(accountId, BiddingPause.startedAt(pausedAt)));
        } catch (error: unknown) {
            this.unlisted = BiddingPause.unknown();
            this.logger.error(BIDDING_LOG_EVENTS.PAUSES_UNREADABLE, { alert: BIDDING_ALERT }, error);
        }
    }

    findByAccountId(accountId: AccountId): BiddingPause {
        return this.byAccount.get(accountId.getValue()) ?? this.unlisted;
    }

    async save(accountId: AccountId, pause: BiddingPause): Promise<void> {
        await this.store(accountId.getValue(), pause);
        this.byAccount.set(accountId.getValue(), pause);
    }

    private async store(accountId: number, pause: BiddingPause): Promise<void> {
        const { since } = pause.getValue();
        if (since === null) return this.dao.delete(accountId);
        await this.dao.upsert({ accountId, pausedAt: since });
    }
}
