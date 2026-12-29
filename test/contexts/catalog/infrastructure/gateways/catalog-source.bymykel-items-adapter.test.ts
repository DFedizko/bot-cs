import { logged } from "@/__builders__/logged.builder";
import { CATALOG_LOG_EVENTS } from "@/contexts/catalog/infrastructure/catalog.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { CS2StickerRarity } from "@/contexts/shared-kernel/domain/sticker-rarity";
import { AgentRarity } from "@/contexts/shared-kernel/domain/agent-rarity";
import { BYMYKEL_CATALOG_HTTP, CATALOG_SOURCE } from "@/contexts/catalog/external/di/catalog.identifiers";
import {
    ByMykelCatalogHttpFakeAdapter,
    type ByMykelFile,
} from "../../external/http/bymykel/bymykel-catalog.http.fake-adapter";
import {
    stickerCrownFoil,
    stickerNotTradable,
    stickerS1mpleGold,
    stickers,
} from "../../external/http/bymykel/__mocks__/stickers.mock";
import { slabLucky13, stickerSlabs } from "../../external/http/bymykel/__mocks__/sticker-slabs.mock";
import {
    graffiti,
    graffitiBloodBoiler,
    graffitiXAxesBrickRed,
} from "../../external/http/bymykel/__mocks__/graffiti.mock";
import { highlightChopperDoubleKill, highlights } from "../../external/http/bymykel/__mocks__/highlights.mock";
import { austinInfernoPackage, crates, kilowattCase } from "../../external/http/bymykel/__mocks__/crates.mock";
import { crimsonAssault, musicKits } from "../../external/http/bymykel/__mocks__/music-kits.mock";
import { patchCrazyBanana, patches } from "../../external/http/bymykel/__mocks__/patches.mock";
import { collectibles, paybackPass } from "../../external/http/bymykel/__mocks__/collectibles.mock";
import { charmLilAva, keychains } from "../../external/http/bymykel/__mocks__/keychains.mock";
import { agents, bloodyDarryl, cmdrMaeJamison } from "../../external/http/bymykel/__mocks__/agents.mock";
import { csgoCaseKey, keys } from "../../external/http/bymykel/__mocks__/keys.mock";

type Entry = { market_hash_name: string | null; rarity?: { id: string } };

const withRarity = (entry: object, id: string) => ({
    ...structuredClone(entry),
    rarity: { id, name: id, color: "#000" },
});
const CONTRABAND_STICKER = {
    ...withRarity(stickerCrownFoil, "rarity_contraband"),
    market_hash_name: "Sticker | Howling Dawn",
};
const DISTINGUISHED_AGENT = { ...withRarity(bloodyDarryl, "rarity_rare_character"), market_hash_name: "Distinguished" };
const EXCEPTIONAL_AGENT = { ...withRarity(bloodyDarryl, "rarity_mythical_character"), market_hash_name: "Exceptional" };
const DEFAULT_RARITY = { ...withRarity(stickerCrownFoil, "rarity_default"), market_hash_name: "Sticker | Default" };
const BLANK_MARKET_NAME = { ...structuredClone(stickerCrownFoil), market_hash_name: "  " };
const IMAGE_NOT_URL = { ...structuredClone(stickerCrownFoil), image: "not a url" };
const BROKEN_ENTRIES = [DEFAULT_RARITY, BLANK_MARKET_NAME, IMAGE_NOT_URL, null];

const tradableNames = (entries: readonly Entry[]) =>
    entries.map(({ market_hash_name }) => market_hash_name).filter((name) => name !== null);

const sourceServes = (container: Container, file: ByMykelFile, entries: readonly unknown[]) =>
    container.rebind(BYMYKEL_CATALOG_HTTP).toConstantValue(ByMykelCatalogHttpFakeAdapter.only({ [file]: entries }));

const loadedItem = async (container: Container, marketHashName: string | null) => {
    const rows = await container.get(CATALOG_SOURCE).load();
    return rows.find((row) => row.marketHashName === marketHashName);
};

let container: Container;

describe("CatalogSourceByMykelItemsAdapter", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each<[ByMykelFile, () => readonly Entry[], ItemType]>([
        ["getStickers", stickers, ItemType.STICKER],
        ["getStickerSlabs", stickerSlabs, ItemType.STICKER_SLAB],
        ["getGraffiti", graffiti, ItemType.GRAFFITI],
        ["getHighlights", highlights, ItemType.SOUVENIR_CHARM],
        ["getCrates", crates, ItemType.CASE],
        ["getMusicKits", musicKits, ItemType.MUSIC_KIT],
        ["getPatches", patches, ItemType.PATCH],
        ["getCollectibles", collectibles, ItemType.COLLECTIBLE],
        ["getKeychains", keychains, ItemType.CHARM],
        ["getAgents", agents, ItemType.AGENT],
        ["getKeys", keys, ItemType.KEY],
    ])("Should give each tradable entry of %s as a row of its type", async (file, entries, type) => {
        sourceServes(container, file, entries());

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows.map((row) => ({ name: row.marketHashName, type: row.type }))).toEqual(
            tradableNames(entries()).map((name) => ({ name, type })),
        );
    });

    it("Should map a sticker to a row without the fields only skins have", async () => {
        sourceServes(container, "getStickers", stickers());

        const item = await loadedItem(container, stickerCrownFoil.market_hash_name);

        expect(item).toEqual({
            type: ItemType.STICKER,
            marketHashName: "Sticker | Crown (Foil)",
            name: "Sticker | Crown (Foil)",
            rarity: CS2StickerRarity.EXOTIC,
            imageUrl: stickerCrownFoil.image,
            weapon: null,
            skin: null,
            wear: null,
            stattrak: null,
            souvenir: null,
            phase: null,
        });
    });

    it("Should keep the name the source displays when it differs from the market name", async () => {
        sourceServes(container, "getCrates", [{ ...kilowattCase, name: "Kilowatt Weapon Case" }]);

        const item = await loadedItem(container, kilowattCase.market_hash_name);

        expect(item?.name).toBe("Kilowatt Weapon Case");
    });

    it.each([
        ["getCollectibles", paybackPass, CS2StickerRarity.BASE_GRADE],
        ["getGraffiti", graffitiXAxesBrickRed, CS2StickerRarity.BASE_GRADE],
        ["getCrates", austinInfernoPackage, CS2StickerRarity.BASE_GRADE],
        ["getStickerSlabs", slabLucky13, CS2StickerRarity.HIGH_GRADE],
        ["getMusicKits", crimsonAssault, CS2StickerRarity.HIGH_GRADE],
        ["getKeychains", charmLilAva, CS2StickerRarity.HIGH_GRADE],
        ["getPatches", patchCrazyBanana, CS2StickerRarity.REMARKABLE],
        ["getGraffiti", graffitiBloodBoiler, CS2StickerRarity.EXOTIC],
        ["getStickers", stickerS1mpleGold, CS2StickerRarity.EXTRAORDINARY],
        ["getStickers", CONTRABAND_STICKER, CS2StickerRarity.CONTRABAND],
        ["getAgents", DISTINGUISHED_AGENT, AgentRarity.DISTINGUISHED],
        ["getAgents", EXCEPTIONAL_AGENT, AgentRarity.EXCEPTIONAL],
        ["getAgents", bloodyDarryl, AgentRarity.SUPERIOR],
        ["getAgents", cmdrMaeJamison, AgentRarity.MASTER],
    ] as const)("Should map the rarity of %s's $1.rarity.id to the CS2 rarity", async (file, entry, rarity) => {
        sourceServes(container, file, [entry]);

        const item = await loadedItem(container, entry.market_hash_name);

        expect(item?.rarity).toBe(rarity);
    });

    it.each([
        ["getKeys", csgoCaseKey],
        ["getHighlights", highlightChopperDoubleKill],
    ] as const)("Should give no rarity to an entry of %s, which has none", async (file, entry) => {
        sourceServes(container, file, [entry]);

        const item = await loadedItem(container, entry.market_hash_name);

        expect(item?.rarity).toBeNull();
    });

    it("Should skip the entries that are not tradable without a warning", async () => {
        sourceServes(container, "getStickers", [stickerNotTradable]);

        const rows = await container.get(CATALOG_SOURCE).load();

        expect({ rows, logs: logged(container).entries }).toEqual({ rows: [], logs: [] });
    });

    it("Should skip the entries the contract rejects", async () => {
        sourceServes(container, "getStickers", [...BROKEN_ENTRIES, stickerCrownFoil]);

        const rows = await container.get(CATALOG_SOURCE).load();

        expect(rows.map(({ marketHashName }) => marketHashName)).toEqual([stickerCrownFoil.market_hash_name]);
    });

    it("Should count the rejected entries of a file in one warning naming its type", async () => {
        sourceServes(container, "getStickers", [...BROKEN_ENTRIES, stickerCrownFoil]);

        await container.get(CATALOG_SOURCE).load();

        expect(logged(container).entriesOf(CATALOG_LOG_EVENTS.ENTRIES_REJECTED)).toEqual([
            { level: "warn", event: CATALOG_LOG_EVENTS.ENTRIES_REJECTED, fields: { itemType: "Sticker", rejected: 4 } },
        ]);
    });
});
