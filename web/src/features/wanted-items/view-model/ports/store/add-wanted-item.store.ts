import { definePort } from "@/shared/lib/define-port";
import type { CatalogItem } from "../../../model/catalog-item";
import type { WantedItemDraft } from "../../../model/wanted-item-draft";
import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import type { Wear } from "@/shared/model/wear/wear";

const ADD_WANTED_ITEM_STORE_PORT = "AddWantedItemStore";

export type AddWantedItemState = {
    item: CatalogItem | null;
    draft: WantedItemDraft | null;
    submitted: boolean;
    pickedPhases: Array<DopplerPhase>;
    pickedWears: Array<Wear>;
    settledNames: Array<string>;
    startAdding: (
        item: CatalogItem,
        draft: WantedItemDraft,
        pickedPhases: Array<DopplerPhase>,
        pickedWears: Array<Wear>,
    ) => void;
    changeDraft: (changes: Partial<WantedItemDraft>) => void;
    pickPhases: (pickedPhases: Array<DopplerPhase>) => void;
    pickWears: (pickedWears: Array<Wear>) => void;
    settleNames: (names: Array<string>) => void;
    markSubmitted: () => void;
    stopAdding: () => void;
};

export type UseAddWantedItemStore = <TValue>(selector: (state: AddWantedItemState) => TValue) => TValue;

const { Provider, usePort } = definePort<UseAddWantedItemStore>(ADD_WANTED_ITEM_STORE_PORT);

export const AddWantedItemStoreProvider = Provider;

export const useAddWantedItemStore: UseAddWantedItemStore = (selector) => usePort()(selector);
