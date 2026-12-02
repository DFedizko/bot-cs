import { ValueObject } from "@/packages/building-blocks/value-object";
import { InvalidTradeUrlError } from "./errors/invalid-trade-url.error";

const TRADE_URL = /^https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=(\d{1,10})&token=([\w-]+)$/;
const STEAM_ID_64_BASE = 76561197960265728n;
const NO_ACCOUNT = 0n;

export class TradeUrl extends ValueObject<string> {
    constructor(value: string) {
        TradeUrl.readPartnerAccountId(value);
        super(value);
    }

    getPartnerSteamId(): string {
        return (STEAM_ID_64_BASE + TradeUrl.readPartnerAccountId(this.value)).toString();
    }

    private static readPartnerAccountId(value: string): bigint {
        const partner = TRADE_URL.exec(value)?.[1];
        if (partner === undefined || BigInt(partner) === NO_ACCOUNT) throw new InvalidTradeUrlError();
        return BigInt(partner);
    }
}
