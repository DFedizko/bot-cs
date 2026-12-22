import type { Logger } from "@/packages/application/logger";
import { Account } from "../../domain/account/account";
import type { AccountChanges } from "../account-changes";
import type { AccountRepository } from "../account.repository";
import { BIDDING_LOG_EVENTS } from "../bidding.log-events";
import type { AuctionGateway } from "../place-bid/auction.gateway";
import type { AccountSnapshotDTO } from "./account-snapshot.gateway";
import type { ActiveTradesGateway } from "./active-trades.gateway";

export class AccountSynchronizer {
    constructor(
        private readonly auctionGateway: AuctionGateway,
        private readonly activeTradesGateway: ActiveTradesGateway,
        private readonly accountRepo: AccountRepository,
        private readonly changes: AccountChanges,
        private readonly logger: Logger,
    ) {}

    async read({ accountId: id, name, balance }: AccountSnapshotDTO): Promise<Account> {
        const activeAuctions = await this.auctionGateway.getActiveAuctions();
        const activeTrades = await this.activeTradesGateway.getActiveTrades();
        const account = Account.sync({ id, name, totalAmount: balance });
        activeAuctions
            .filter((auction) => account.isMe(auction.bidderId))
            .forEach((auction) => this.hold(account, auction.id, auction.highestBid));
        activeTrades.forEach((trade) => this.hold(account, trade.itemId, trade.value));
        return account;
    }

    async store(account: Account, previous?: Account): Promise<void> {
        const drift = previous && account.getAvailableAmount() - previous.getAvailableAmount();
        await this.changes.during(() => this.accountRepo.save(account));
        this.logger.info(BIDDING_LOG_EVENTS.ACCOUNT_SYNCHRONIZED, {
            accountName: account.getName(),
            totalBalance: account.getTotalAmount(),
            reservedBalance: account.getReservedAmount(),
            availableBalance: account.getAvailableAmount(),
            ...(drift !== undefined && { drift }),
        });
    }

    private hold(account: Account, itemId: number, value: number): void {
        if (account.hasReservationFor(itemId)) return;
        account.credit(value);
        account.reserveFor(itemId, value);
    }
}
