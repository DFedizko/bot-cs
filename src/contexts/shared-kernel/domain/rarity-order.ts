import { AgentRarity } from "./agent-rarity";
import type { ItemRarity } from "./item-rarity";
import { Rarity } from "./rarity";
import { CS2StickerRarity } from "./sticker-rarity";

export const RARITY_ORDER: readonly ItemRarity[] = [
    CS2StickerRarity.BASE_GRADE,
    Rarity.CONSUMER_GRADE,
    Rarity.INDUSTRIAL_GRADE,
    CS2StickerRarity.HIGH_GRADE,
    AgentRarity.DISTINGUISHED,
    Rarity.MIL_SPEC_GRADE,
    CS2StickerRarity.REMARKABLE,
    AgentRarity.EXCEPTIONAL,
    Rarity.RESTRICTED,
    CS2StickerRarity.EXOTIC,
    AgentRarity.SUPERIOR,
    Rarity.CLASSIFIED,
    AgentRarity.MASTER,
    Rarity.COVERT,
    Rarity.EXTRAORDINARY,
    Rarity.CONTRABAND,
];
