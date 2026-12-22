import type { AddedMark } from "./added-mark";

const SEPARATOR = ", ";
const COINS = " coins";

export function describeCatalogResult(name: string, added: AddedMark | null): string {
    if (!added) return name;
    const max = `max ${added.max.value}${added.max.coin ? COINS : ""}`;
    return [name, "added", ...(added.paused ? ["paused"] : []), max].join(SEPARATOR);
}
