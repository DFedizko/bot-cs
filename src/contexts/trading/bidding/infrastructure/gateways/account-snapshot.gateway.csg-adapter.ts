import type { SocketMetadataHttp } from "@/contexts/trading/shared/infrastructure/csgoempire/http/socket-metadata.http";
import type {
    AccountSnapshotDTO,
    AccountSnapshotGateway,
} from "../../application/synchronize-account/account-snapshot.gateway";

export class AccountSnapshotGatewayCsgAdapter implements AccountSnapshotGateway {
    constructor(private readonly socketMetadataHttp: SocketMetadataHttp) {}

    async current(): Promise<AccountSnapshotDTO> {
        const { user } = await this.socketMetadataHttp.getSocketMetadata();
        return { accountId: user.id, name: user.steam_name, balance: user.balance };
    }
}
