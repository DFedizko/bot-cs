import { describe, expect, it } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { createAppWrapper } from "@/__builders__/create-app-wrapper";
import { createEditDraft } from "@/features/wanted-items/model/create-edit-draft";
import { useEditWantedItemStore } from "@/features/wanted-items/view-model/adapters/store/edit-wanted-item.store";
import { useEditWantedItemViewModel } from "@/features/wanted-items/view-model/useEditWantedItemViewModel";
import { wantedItemBuilder } from "../__builders__/wanted-item.builder";

const ACCOUNT_ID = "6528461";
const OTHER_ACCOUNT_ID = "7104022";

describe("useEditWantedItemViewModel", () => {
    it("Should stop editing when it leaves the page", () => {
        const item = wantedItemBuilder();
        const { unmount } = renderHook(() => useEditWantedItemViewModel(ACCOUNT_ID), { wrapper: createAppWrapper() });
        act(() => useEditWantedItemStore.getState().startEditing(item, createEditDraft(item, "COIN")));

        unmount();

        expect(useEditWantedItemStore.getState().item).toBeNull();
    });

    it("Should stop editing when the account changes, so it never edits the other account's item", () => {
        const item = wantedItemBuilder();
        const { rerender } = renderHook(({ accountId }) => useEditWantedItemViewModel(accountId), {
            wrapper: createAppWrapper(),
            initialProps: { accountId: ACCOUNT_ID },
        });
        act(() => useEditWantedItemStore.getState().startEditing(item, createEditDraft(item, "COIN")));

        rerender({ accountId: OTHER_ACCOUNT_ID });

        expect(useEditWantedItemStore.getState().item).toBeNull();
    });
});
