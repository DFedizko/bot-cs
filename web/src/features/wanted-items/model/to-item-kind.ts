import type { ItemType } from "./item-type";
import { toWeaponLabel } from "./to-weapon-label";

type KindParts = { name: string; type: ItemType; weapon: string | null };

export const toItemKind = ({ name, type, weapon }: KindParts) => (weapon ? toWeaponLabel(name, weapon) : type);
