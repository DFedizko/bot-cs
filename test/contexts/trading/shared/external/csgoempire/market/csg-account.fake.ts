import type { InventoryItem } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-inventory";
import type { ActiveDeposit } from "@/contexts/trading/deposit/infrastructure/http/csgoempire/get-active-trades";
import { depositableItem } from "@/contexts/trading/deposit/external/http/csgoempire/__mocks__/inventory.mock";
import { CsgSocketFake } from "./csg-socket.fake";

export type CsgAccountProps = { id: number; name: string; steamId: string; tradeUrl: string; balance: number };
export type OwnedItem = { itemId: number; assetId: string; marketName: string; valueCents: number };

const ACCESS_TOKEN_MS = 24 * 60 * 60_000;

export class CsgAccountFake {
    readonly id: number;
    readonly name: string;
    readonly steamId: string;
    readonly tradeUrl: string;
    socket: CsgSocketFake;
    readonly items: InventoryItem[] = [];
    balance: number;
    accessTokenExpiresAt: string | null = null;
    private restrictedUntil = 0;

    constructor(props: CsgAccountProps) {
        ({ id: this.id, name: this.name, steamId: this.steamId, tradeUrl: this.tradeUrl } = props);
        this.balance = props.balance;
        this.socket = new CsgSocketFake(props.id, props.name);
    }

    openSocket(): void {
        this.socket = new CsgSocketFake(this.id, this.name);
    }

    saveAccessToken(): void {
        this.accessTokenExpiresAt = new Date(Date.now() + ACCESS_TOKEN_MS).toISOString();
    }

    restrictFor(durationMs: number): void {
        this.restrictedUntil = Date.now() + durationMs;
    }

    restrictionLeftMs(): number {
        return Math.max(0, this.restrictedUntil - Date.now());
    }

    own({ itemId, assetId, marketName, valueCents }: OwnedItem): void {
        const known = { id: itemId, asset_id: Number(assetId), market_name: marketName, market_value: valueCents };
        this.items.push(depositableItem({ ...known, stickers: [] }));
    }

    partner(): NonNullable<ActiveDeposit["metadata"]["partner"]> {
        return {
            steam_id: this.steamId,
            steam_name: this.name,
            avatar: "",
            avatar_full: "",
            profile_url: `https://steamcommunity.com/profiles/${this.steamId}/`,
            timecreated: 0,
            steam_level: 1,
        };
    }
}
