import { describe, expect, it } from "bun:test";
import { toRowKey } from "@/features/wanted-items/model/to-row-key";

const PLAIN = { metaKey: false, ctrlKey: false };
const WITH_META = { metaKey: true, ctrlKey: false };
const WITH_CTRL = { metaKey: false, ctrlKey: true };

describe("toRowKey", () => {
    it.each([
        ["ArrowDown", PLAIN, "ArrowDown"],
        ["ArrowDown", WITH_META, "End"],
        ["ArrowUp", WITH_META, "Home"],
        ["n", WITH_CTRL, "ArrowDown"],
        ["j", WITH_CTRL, "ArrowDown"],
        ["p", WITH_CTRL, "ArrowUp"],
        ["k", WITH_CTRL, "ArrowUp"],
        ["n", PLAIN, "n"],
    ])("Should read %s %o as %s", (key, modifiers, rowKey) => {
        expect(toRowKey({ key, ...modifiers })).toBe(rowKey);
    });
});
