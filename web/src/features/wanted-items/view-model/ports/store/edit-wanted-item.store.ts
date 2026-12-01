import { definePort } from "@/shared/lib/define-port";
import type { WantedItem } from "../../../model/wanted-item";
import type { WantedItemDraft } from "../../../model/wanted-item-draft";

const EDIT_WANTED_ITEM_STORE_PORT = "EditWantedItemStore";

export type EditWantedItemState = {
    item: WantedItem | null;
    draft: WantedItemDraft | null;
    submitted: boolean;
    startEditing: (item: WantedItem, draft: WantedItemDraft) => void;
    changeDraft: (changes: Partial<WantedItemDraft>) => void;
    markSubmitted: () => void;
    stopEditing: () => void;
};

export type UseEditWantedItemStore = <TValue>(selector: (state: EditWantedItemState) => TValue) => TValue;

const { Provider, usePort } = definePort<UseEditWantedItemStore>(EDIT_WANTED_ITEM_STORE_PORT);

export const EditWantedItemStoreProvider = Provider;

export const useEditWantedItemStore: UseEditWantedItemStore = (selector) => usePort()(selector);
