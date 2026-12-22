import { normalizeMockText } from "./normalize-mock-text";

const SPACES = /\s+/;

export const holdsMockText = (name: string, text: string) => {
    const words = normalizeMockText(text).split(SPACES).filter(Boolean);
    const normalizedName = normalizeMockText(name);
    return words.length > 0 && words.every((word) => normalizedName.includes(word));
};
