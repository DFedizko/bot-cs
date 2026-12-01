const AWP_SKINS = [
    "Asiimov",
    "Containment Breach",
    "Dragon Lore",
    "Electric Hive",
    "Fade",
    "Graphite",
    "Gungnir",
    "Hyper Beast",
    "Lightning Strike",
    "Medusa",
    "Neo-Noir",
    "Redline",
    "Wildfire",
];
const WEARS = ["Battle-Scarred", "Factory New", "Field-Tested", "Minimal Wear", "Well-Worn"];
const STATTRAK = "StatTrak™ ";
const FIRST_POSITION = 1;
const NAMES_PER_VARIANT = AWP_SKINS.length * WEARS.length;

export function expectedAwpName(position: number): string {
    const index = position - FIRST_POSITION;
    const inVariant = index % NAMES_PER_VARIANT;
    const prefix = index < NAMES_PER_VARIANT ? "" : STATTRAK;
    return `${prefix}AWP | ${AWP_SKINS[Math.floor(inVariant / WEARS.length)]} (${WEARS[inVariant % WEARS.length]})`;
}
