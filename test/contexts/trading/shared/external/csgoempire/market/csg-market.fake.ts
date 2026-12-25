import { FailurePlanFake } from "@/__builders__/failure-plan.fake";
import type { Transaction } from "@/contexts/trade-records/infrastructure/http/csgoempire/get-transactions";
import { CsgAccountFake, type CsgAccountProps } from "./csg-account.fake";
import { CsgAuctionsFake } from "./csg-auctions.fake";
import { CsgDepositsFake } from "./csg-deposits.fake";
import { CsgHttpClientFake } from "./csg-http-client.fake";
import { purchaseEntries, saleEntries } from "./csg-ledger.fake";
import { CsgPurchasesFake } from "./csg-purchases.fake";
import { CsgRequestMeterFake } from "./csg-request-meter.fake";

export class CsgMarketFake {
    readonly requests = new CsgRequestMeterFake();
    readonly failures = new FailurePlanFake();
    readonly purchases = new CsgPurchasesFake();
    readonly deposits = new CsgDepositsFake();
    readonly auctions = new CsgAuctionsFake(
        (event, payload) => this.announce(event, payload),
        (buyer, lot, cents) => this.purchases.open(buyer, lot, cents),
    );
    private readonly accounts: CsgAccountFake[] = [];

    join(props: CsgAccountProps): CsgAccountFake {
        const account = new CsgAccountFake(props);
        this.accounts.push(account);
        return account;
    }

    clientFor(account: CsgAccountFake): CsgHttpClientFake {
        return new CsgHttpClientFake(this, account);
    }

    transactionsOf(account: CsgAccountFake): Transaction[] {
        return [
            ...this.purchases.tradesOf(account).flatMap((trade) => purchaseEntries(trade)),
            ...this.deposits.salesOf(account).flatMap((sale) => saleEntries(sale)),
        ].toSorted((older, newer) => newer.timestamp_raw - older.timestamp_raw);
    }

    private announce(event: string, payload: unknown): void {
        this.accounts.forEach(({ socket }) => socket.receive(event, payload));
    }
}
