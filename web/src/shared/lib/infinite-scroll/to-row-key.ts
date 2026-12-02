type KeyPress = { key: string; metaKey: boolean; ctrlKey: boolean };

const META_KEYS: Readonly<Partial<Record<string, string>>> = { ArrowDown: "End", ArrowUp: "Home" };
const CTRL_KEYS: Readonly<Partial<Record<string, string>>> = {
    n: "ArrowDown",
    j: "ArrowDown",
    p: "ArrowUp",
    k: "ArrowUp",
};

export function toRowKey({ key, metaKey, ctrlKey }: KeyPress): string {
    if (metaKey) return META_KEYS[key] ?? key;
    if (ctrlKey) return CTRL_KEYS[key] ?? key;
    return key;
}
