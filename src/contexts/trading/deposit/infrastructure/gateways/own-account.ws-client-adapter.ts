import type { OwnAccount } from "../../application/own-account";
import { UnknownAccountError } from "../../application/unknown-account.error";
import type { CsgDepositWsClient } from "../ws/csgoempire/csg-deposit.ws-client";

export class OwnAccountWsClientAdapter implements OwnAccount {
    constructor(private readonly wsClient: CsgDepositWsClient) {}

    verify(accountId: number): void {
        if (accountId !== this.wsClient.accountId) throw new UnknownAccountError(accountId);
    }
}
