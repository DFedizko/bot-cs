import { describe, expect, it } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { useCommandPaletteStore } from "@/shared/adapters/store/command-palette.store";

const renderStore = () =>
    renderHook(() => ({
        open: useCommandPaletteStore((state) => state.open),
        setOpen: useCommandPaletteStore((state) => state.setOpen),
        toggleOpen: useCommandPaletteStore((state) => state.toggleOpen),
        text: useCommandPaletteStore((state) => state.text),
        changeText: useCommandPaletteStore((state) => state.changeText),
        openWith: useCommandPaletteStore((state) => state.openWith),
    }));

describe("useCommandPaletteStore", () => {
    it("Should start closed", () => {
        expect(renderStore().result.current.open).toBe(false);
    });

    it("Should open and close on toggle", () => {
        const { result } = renderStore();

        act(() => result.current.toggleOpen());

        expect(result.current.open).toBe(true);
    });

    it("Should open with a text already typed", () => {
        const { result } = renderStore();

        act(() => result.current.openWith("dragon lore"));

        expect(result.current).toMatchObject({ open: true, text: "dragon lore" });
    });

    it.each(["setOpen", "toggleOpen"] as const)("Should open without the last text through %s", (action) => {
        const { result } = renderStore();
        act(() => result.current.setOpen(false));
        act(() => result.current.changeText("dragon lore"));

        act(() => result.current[action](true));

        expect(result.current).toMatchObject({ open: true, text: "" });
    });

    it("Should take the state it is given", () => {
        const { result } = renderStore();
        act(() => result.current.toggleOpen());

        act(() => result.current.setOpen(false));

        expect(result.current.open).toBe(false);
    });
});
