import { WEARS } from "@/shared/model/wear/wears";

export type SkinName = {
    fullName: string;
    spokenName: string;
    weapon: string | null;
    skin: string;
    phase: string | null;
    isStatTrak: boolean;
    isSouvenir: boolean;
};

const NAME_NOT_KNOWN = "Name not known yet";
const STATTRAK = "StatTrak™ ";
const SOUVENIR = "Souvenir ";
const PART_SEPARATOR = " | ";
const MARKET_NAME = new RegExp(`^(?<name>.+?)(?: \\((?:${WEARS.join("|")})\\))?(?: - (?<phase>.+))?$`);

const splitName = (name: string) => {
    const [first, ...others] = name.split(PART_SEPARATOR);
    if (others.length === 0) return { weapon: null, skin: first };
    return { weapon: first, skin: others.join(PART_SEPARATOR) };
};

export function toSkinName(itemName: string | null): SkinName {
    const { name = NAME_NOT_KNOWN, phase = null } = MARKET_NAME.exec(itemName ?? "")?.groups ?? {};
    const fullName = name.replace(STATTRAK, "").replace(SOUVENIR, "");
    return {
        fullName,
        spokenName: phase ? `${name} ${phase}` : name,
        ...splitName(fullName),
        phase,
        isStatTrak: name.includes(STATTRAK),
        isSouvenir: name.startsWith(SOUVENIR),
    };
}
