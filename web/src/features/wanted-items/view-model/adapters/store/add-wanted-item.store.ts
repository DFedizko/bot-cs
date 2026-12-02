import { create } from "zustand";
import type { AddWantedItemState } from "../../ports/store/add-wanted-item.store";

export const useAddWantedItemStore = create<AddWantedItemState>()((set) => ({
    item: null,
    draft: null,
    submitted: false,
    pickedWears: [],
    startAdding: (item, draft, pickedWears) => set({ item, draft, pickedWears, submitted: false }),
    changeDraft: (changes) => set(({ draft }) => ({ draft: draft && { ...draft, ...changes } })),
    pickWears: (pickedWears) => set({ pickedWears }),
    markSubmitted: () => set({ submitted: true }),
    stopAdding: () => set({ item: null, draft: null, pickedWears: [], submitted: false }),
}));
