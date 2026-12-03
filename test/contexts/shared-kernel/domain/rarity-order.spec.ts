import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { CS2StickerRarity } from "@/contexts/shared-kernel/domain/sticker-rarity";
import { AgentRarity } from "@/contexts/shared-kernel/domain/agent-rarity";
import { RARITY_ORDER } from "@/contexts/shared-kernel/domain/rarity-order";
import type { ItemRarity } from "@/contexts/shared-kernel/domain/item-rarity";

const EVERY_RARITY = [
    ...new Set<ItemRarity>([
        ...Object.values(Rarity),
        ...Object.values(CS2StickerRarity),
        ...Object.values(AgentRarity),
    ]),
];

describe("RARITY_ORDER", () => {
    it("Should order every rarity from the lowest tier to the highest, peers of a tier side by side", () => {
        const order = [...RARITY_ORDER];

        expect(order).toEqual([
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
        ]);
    });

    it("Should keep the weapon rarities in their official order, from Consumer Grade to Contraband", () => {
        const weaponRarities = RARITY_ORDER.filter((rarity) => Object.values<string>(Rarity).includes(rarity));

        expect(weaponRarities).toEqual(Object.values(Rarity));
    });

    it("Should hold each rarity once", () => {
        const distinct = new Set(RARITY_ORDER);

        expect([...distinct].toSorted()).toEqual(EVERY_RARITY.toSorted());
    });

    it("Should sort rarities from the lowest to the highest by their index in it", () => {
        const shuffled = [Rarity.CONTRABAND, CS2StickerRarity.REMARKABLE, Rarity.COVERT, CS2StickerRarity.BASE_GRADE];

        const sorted = shuffled.toSorted((first, second) => RARITY_ORDER.indexOf(first) - RARITY_ORDER.indexOf(second));

        expect(sorted).toEqual([
            CS2StickerRarity.BASE_GRADE,
            CS2StickerRarity.REMARKABLE,
            Rarity.COVERT,
            Rarity.CONTRABAND,
        ]);
    });
});
