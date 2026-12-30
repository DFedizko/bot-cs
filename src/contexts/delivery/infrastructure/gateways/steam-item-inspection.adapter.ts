import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";
import type { ItemInspectionGateway } from "../../application/inspect-item/item-inspection.gateway";
import type { SteamCredentials } from "../../application/steam-credentials";
import { SteamItemProperties } from "../steam/steam-item-properties";
import type { SteamSessions } from "../steam/steam-sessions";

export class SteamItemInspectionAdapter implements ItemInspectionGateway {
    private readonly lastReadings = new Map<number, Promise<unknown>>();

    constructor(
        private readonly sessions: SteamSessions,
        private readonly credentials: SteamCredentials,
    ) {}

    inspect(accountId: number, steamOfferId: string): Promise<ItemInspection | undefined> {
        const previous = this.lastReadings.get(accountId) ?? Promise.resolve();
        const reading = previous.then(() => this.read(accountId, steamOfferId));
        this.lastReadings.set(
            accountId,
            reading.catch(() => undefined),
        );
        return reading;
    }

    private async read(accountId: number, steamOfferId: string): Promise<ItemInspection | undefined> {
        const { username, password, sharedSecret, identitySecret } = await this.credentials.forAccount(accountId);
        const session = this.sessions.sessionFor({ accountName: username, password, sharedSecret, identitySecret });
        return SteamItemProperties.read(await session.readReceivedProperties(steamOfferId));
    }
}
