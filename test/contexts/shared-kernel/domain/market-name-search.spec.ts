import { MarketNameSearch } from "@/contexts/shared-kernel/domain/market-name-search";

const SAFETY_NET = "AK-47 | Safety Net (Minimal Wear)";
const STATTRAK_SAFETY_NET = "StatTrak™ AK-47 | Safety Net (Minimal Wear)";
const DRAGON_KING = "M4A4 | 龍王 (Dragon King) (Field-Tested)";
const MUERTOS = "Sticker | DÍA de Muertos";

const finds = (text: string, marketName: string) =>
    new MarketNameSearch(text).matches(MarketNameSearch.normalize(marketName));

describe("MarketNameSearch", () => {
    it.each([
        ["safety ak", SAFETY_NET],
        ["SAFETY   net", SAFETY_NET],
        ["ak-47 | safety net (minimal", SAFETY_NET],
        ["stattrak™ safety", STATTRAK_SAFETY_NET],
        ["龍王 field", DRAGON_KING],
        ["día", MUERTOS],
    ])("Should match %p with %p", (text, marketName) => {
        expect(finds(text, marketName)).toBe(true);
    });

    it.each([
        ["safety m4a4", SAFETY_NET],
        ["ak%net", SAFETY_NET],
        ["ak_47", SAFETY_NET],
        ["", SAFETY_NET],
        [" | ( ) ", SAFETY_NET],
    ])("Should not match %p with %p", (text, marketName) => {
        expect(finds(text, marketName)).toBe(false);
    });

    it("Should tell a name that starts with the text", () => {
        const search = new MarketNameSearch("AK-47 | safety");

        const starts = [SAFETY_NET, STATTRAK_SAFETY_NET].map((name) =>
            search.startsName(MarketNameSearch.normalize(name)),
        );

        expect(starts).toEqual([true, false]);
    });

    it("Should equal a search for the same words written another way", () => {
        const search = new MarketNameSearch("AK-47 | Safety");

        expect(search.equals(new MarketNameSearch("ak-47 (safety)"))).toBe(true);
    });
});
