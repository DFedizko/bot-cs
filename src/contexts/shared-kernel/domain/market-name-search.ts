import { ValueObject } from "@/packages/building-blocks/value-object";

type SearchedText = { text: string; words: string[] };

export class MarketNameSearch extends ValueObject<SearchedText> {
    private static readonly IGNORED_SYMBOLS = /[|()]/g;
    private static readonly WHITESPACE = /\s+/;
    private static readonly WORD_SEPARATOR = " ";

    constructor(text: string) {
        const normalized = MarketNameSearch.normalize(text);
        super({ text: normalized, words: MarketNameSearch.wordsOf(normalized) });
    }

    static normalize(text: string): string {
        const spaced = text.toLowerCase().replace(MarketNameSearch.IGNORED_SYMBOLS, MarketNameSearch.WORD_SEPARATOR);
        return MarketNameSearch.wordsOf(spaced).join(MarketNameSearch.WORD_SEPARATOR);
    }

    private static wordsOf(text: string): string[] {
        return text.split(MarketNameSearch.WHITESPACE).filter((word) => word.length > 0);
    }

    getText(): string {
        return this.value.text;
    }

    matches(normalizedName: string): boolean {
        const { words } = this.value;
        return words.length > 0 && words.every((word) => normalizedName.includes(word));
    }

    startsName(normalizedName: string): boolean {
        return normalizedName.startsWith(this.value.text);
    }
}
