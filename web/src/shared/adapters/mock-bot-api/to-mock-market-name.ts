import { MOCK_STARRED_WEAPONS } from "./mock-starred-weapons";

type NamedParts = {
    weapon: string;
    skin: string | null;
    wear: string | null;
    stattrak: boolean;
    phase?: string | null;
};

const STATTRAK = "StatTrak™ ";
const STAR = "★ ";

export const toMockMarketName = ({ weapon, skin, wear, stattrak, phase }: NamedParts) =>
    [
        MOCK_STARRED_WEAPONS.has(weapon) ? STAR : "",
        stattrak ? STATTRAK : "",
        weapon,
        skin ? ` | ${skin}` : "",
        wear ? ` (${wear})` : "",
        phase ? ` - ${phase}` : "",
    ].join("");
