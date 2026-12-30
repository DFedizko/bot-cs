import type { FormattedMoney } from "@/shared/model/currency/formatted-money";
import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import type { RarityTone } from "@/shared/model/rarity/rarity-tone";
import type { TonedText, TonedValue } from "./toned-value";
import type { TradeLock } from "./trade-lock";

export type TradeRow = {
    id: string;
    name: string;
    imageUrl: string | null;
    rarityName: string | null;
    tone: RarityTone | null;
    status: string;
    tradeLock: TradeLock | null;
    origin: string;
    phase: DopplerPhase | null;
    wearFloat: string | null;
    patternNumber: number | null;
    rarePatterns: ReadonlyArray<string>;
    aboveReference: string | null;
    cost: FormattedMoney | null;
    sale: FormattedMoney | null;
    profit: TonedValue<FormattedMoney> | null;
    return: TonedText | null;
    cycleTime: string | null;
    dailyReturn: TonedText | null;
    boughtOn: string | null;
    soldOn: string | null;
};
