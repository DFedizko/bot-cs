import { create } from "zustand";
import type { CommandPaletteState } from "@/shared/lib/store/command-palette.store";

const OPENED = { open: true, text: "" };
const CLOSED = { open: false };

export const useCommandPaletteStore = create<CommandPaletteState>()((set) => ({
    open: false,
    text: "",
    setOpen: (open) => set(open ? OPENED : CLOSED),
    toggleOpen: () => set(({ open }) => (open ? CLOSED : OPENED)),
    openWith: (text) => set({ open: true, text }),
    changeText: (text) => set({ text }),
}));
