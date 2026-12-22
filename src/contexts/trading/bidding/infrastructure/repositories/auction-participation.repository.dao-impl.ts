import type { Clock } from "@/packages/application/clock";
import type { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { AuctionParticipationRepository } from "../../application/auction-participation.repository";
import type { AuctionId } from "../../domain/auction-participation/auction-id";
import type { AuctionParticipation } from "../../domain/auction-participation/auction-participation";
import type { AuctionParticipationDao } from "../daos/auction-participation.dao";
import { AuctionParticipationMapper } from "../persistence/auction-participation.mapper";

export class AuctionParticipationRepositoryDaoImpl implements AuctionParticipationRepository {
    constructor(
        private readonly dao: AuctionParticipationDao,
        private readonly clock: Clock,
    ) {}

    async findByAuctionId(auctionId: AuctionId): Promise<AuctionParticipation | undefined> {
        const row = await this.dao.findByAuctionId(auctionId.getValue());
        return row && AuctionParticipationMapper.toAggregate(row);
    }

    async findManyByAccountId(accountId: AccountId): Promise<AuctionParticipation[]> {
        const rows = await this.dao.findByAccountId(accountId.getValue());
        return rows.map((row) => AuctionParticipationMapper.toAggregate(row));
    }

    async findAll(): Promise<AuctionParticipation[]> {
        const rows = await this.dao.findAll();
        return rows.map((row) => AuctionParticipationMapper.toAggregate(row));
    }

    async save(participation: AuctionParticipation): Promise<void> {
        await this.dao.upsert(AuctionParticipationMapper.toRow(participation, this.clock.now()));
    }

    async removeByAuctionId(auctionId: AuctionId): Promise<void> {
        await this.dao.delete(auctionId.getValue());
    }
}
