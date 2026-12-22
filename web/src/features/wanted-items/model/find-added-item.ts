import type { WantedItem } from "./wanted-item";

export const findAddedItem = (added: ReadonlyArray<WantedItem>, name: string) =>
    added.find((item) => item.name === name);
