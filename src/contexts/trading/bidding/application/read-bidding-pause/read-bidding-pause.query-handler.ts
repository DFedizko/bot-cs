import type { QueryHandler } from "@/packages/building-blocks/query-handler";
import { AccountNotFoundError } from "../../domain/account/errors/account-not-found.error";
import type { AccountPauseDao } from "./account-pause.dao";
import { ReadBiddingPauseQuery } from "./read-bidding-pause.query";
import type { ReadBiddingPauseResponse } from "./read-bidding-pause.response";

export class ReadBiddingPauseQueryHandler implements QueryHandler<ReadBiddingPauseQuery, ReadBiddingPauseResponse> {
    constructor(private readonly dao: AccountPauseDao) {}

    subscribedTo(): string {
        return ReadBiddingPauseQuery.QUERY_NAME;
    }

    async handle({ accountId }: ReadBiddingPauseQuery): Promise<ReadBiddingPauseResponse> {
        const pause = await this.dao.findByAccountId(accountId);
        if (!pause) throw new AccountNotFoundError(accountId);
        return pause;
    }
}
