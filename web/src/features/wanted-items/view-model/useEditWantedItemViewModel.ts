import { CURRENCY_UNIT_NAMES } from "@/shared/model/currency/currency-unit-names";
import { useEffect } from "react";
import { describePercentage } from "../model/describe-percentage";
import { isNoLongerWanted } from "../model/is-no-longer-wanted";
import { toWantedItemChanges } from "../model/to-wanted-item-changes";
import { toWantedItemView } from "../model/to-wanted-item-view";
import { toWearChoices } from "../model/to-wear-choices";
import { validateMax } from "../model/validate-max";
import { useEditWantedItemMutation } from "./mutations/useEditWantedItemMutation";
import { useWantedItemsService } from "./ports/wanted-items.service";
import { useEditWantedItemStore } from "./ports/store/edit-wanted-item.store";

export function useEditWantedItemViewModel(accountId: string) {
    const item = useEditWantedItemStore((state) => state.item);
    const draft = useEditWantedItemStore((state) => state.draft);
    const submitted = useEditWantedItemStore((state) => state.submitted);
    const changeDraft = useEditWantedItemStore((state) => state.changeDraft);
    const markSubmitted = useEditWantedItemStore((state) => state.markSubmitted);
    const stopEditing = useEditWantedItemStore((state) => state.stopEditing);
    const { mutate, isPending, error, reset } = useEditWantedItemMutation(useWantedItemsService(), accountId);
    const maxError = draft ? validateMax(draft) : null;
    const noLongerWanted = isNoLongerWanted(error);
    useEffect(() => stopEditing, [stopEditing]);

    const close = () => {
        reset();
        stopEditing();
    };

    const submit = () => {
        markSubmitted();
        if (!item || !draft || maxError) return;
        const changes = toWantedItemChanges(item, draft);
        if (changes) mutate({ name: item.name, changes }, { onSuccess: close });
        else close();
    };

    return {
        item: item ? toWantedItemView(item) : null,
        wears: item ? toWearChoices(item) : [],
        draft,
        maxError: submitted ? maxError : null,
        percentageHint: describePercentage(draft?.percentage ?? ""),
        valueUnit: draft ? CURRENCY_UNIT_NAMES[draft.currency] : "",
        noLongerWanted,
        failed: error !== null && !noLongerWanted,
        pending: isPending,
        changeDraft,
        submit,
        close,
    };
}

export type EditWantedItemViewModel = ReturnType<typeof useEditWantedItemViewModel>;
