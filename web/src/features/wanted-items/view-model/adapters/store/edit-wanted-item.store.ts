import { create } from "zustand";
import type { EditWantedItemState } from "../../ports/store/edit-wanted-item.store";

export const useEditWantedItemStore = create<EditWantedItemState>()((set) => ({
    item: null,
    draft: null,
    submitted: false,
    startEditing: (item, draft) => set({ item, draft, submitted: false }),
    changeDraft: (changes) => set(({ draft }) => ({ draft: draft && { ...draft, ...changes } })),
    markSubmitted: () => set({ submitted: true }),
    stopEditing: () => set({ item: null, draft: null, submitted: false }),
}));
