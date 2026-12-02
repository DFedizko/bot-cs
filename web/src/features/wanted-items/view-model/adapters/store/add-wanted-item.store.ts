import { create } from "zustand";
import type { AddWantedItemState } from "../../ports/store/add-wanted-item.store";

export const useAddWantedItemStore = create<AddWantedItemState>()((set) => ({
    item: null,
    draft: null,
    submitted: false,
    pickedWears: [],
    settledNames: [],
    startAdding: (item, draft, pickedWears) => set({ item, draft, pickedWears, settledNames: [], submitted: false }),
    changeDraft: (changes) => set(({ draft }) => ({ draft: draft && { ...draft, ...changes } })),
    pickWears: (pickedWears) => set({ pickedWears }),
    settleNames: (names) => set(({ settledNames }) => ({ settledNames: [...settledNames, ...names] })),
    markSubmitted: () => set({ submitted: true }),
    stopAdding: () => set({ item: null, draft: null, pickedWears: [], settledNames: [], submitted: false }),
}));
