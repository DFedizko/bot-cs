import { create } from "zustand";
import type { AddWantedItemState } from "../../ports/store/add-wanted-item.store";

export const useAddWantedItemStore = create<AddWantedItemState>()((set) => ({
    item: null,
    draft: null,
    submitted: false,
    pickedPhases: [],
    pickedWears: [],
    settledNames: [],
    startAdding: (item, draft, pickedPhases, pickedWears) =>
        set({ item, draft, pickedPhases, pickedWears, settledNames: [], submitted: false }),
    changeDraft: (changes) => set(({ draft }) => ({ draft: draft && { ...draft, ...changes } })),
    pickPhases: (pickedPhases) => set({ pickedPhases }),
    pickWears: (pickedWears) => set({ pickedWears }),
    settleNames: (names) => set(({ settledNames }) => ({ settledNames: [...settledNames, ...names] })),
    markSubmitted: () => set({ submitted: true }),
    stopAdding: () =>
        set({ item: null, draft: null, pickedPhases: [], pickedWears: [], settledNames: [], submitted: false }),
}));
