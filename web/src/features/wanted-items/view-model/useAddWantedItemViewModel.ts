import type { AddedWantedItem } from "../model/added-wanted-item";
import type { CatalogItem } from "../model/catalog-item";
import { describeAddButton } from "../model/describe-add-button";
import { describeAddFailures } from "../model/describe-add-failures";
import { describePercentage } from "../model/describe-percentage";
import { isAddable } from "../model/is-addable";
import { pickNamesToAdd } from "../model/pick-names-to-add";
import { toCatalogItemView } from "../model/to-catalog-item-view";
import { toNewWantedItem } from "../model/to-new-wanted-item";
import { toRetryWears } from "../model/to-retry-wears";
import { toSingleOutcome } from "../model/to-single-outcome";
import { toWearChoices } from "../model/to-wear-choices";
import { validateMax } from "../model/validate-max";
import { useAddWantedItemMutation } from "./mutations/useAddWantedItemMutation";
import { useCatalogService } from "./ports/catalog.service";
import { useWantedItemsService } from "./ports/wanted-items.service";
import { useAddWantedItemStore } from "./ports/store/add-wanted-item.store";
import { useCatalogWearsQuery } from "./queries/useCatalogWearsQuery";

const NO_WEARS: Array<CatalogItem> = [];
const NOTHING_ADDED: Array<AddedWantedItem> = [];
const ADDED_OUTCOME = "added";

export function useAddWantedItemViewModel(accountId: string) {
    const item = useAddWantedItemStore((state) => state.item);
    const draft = useAddWantedItemStore((state) => state.draft);
    const submitted = useAddWantedItemStore((state) => state.submitted);
    const pickedWears = useAddWantedItemStore((state) => state.pickedWears);
    const changeDraft = useAddWantedItemStore((state) => state.changeDraft);
    const pickWears = useAddWantedItemStore((state) => state.pickWears);
    const markSubmitted = useAddWantedItemStore((state) => state.markSubmitted);
    const stopAdding = useAddWantedItemStore((state) => state.stopAdding);
    const wearsQuery = useCatalogWearsQuery(useCatalogService(), item?.marketHashName ?? null);
    const { mutate, isPending, data, reset } = useAddWantedItemMutation(useWantedItemsService(), accountId);
    const wears = wearsQuery.data?.items ?? NO_WEARS;
    const added = data ?? NOTHING_ADDED;
    const names = item ? pickNamesToAdd(item, wears, pickedWears) : [];
    const maxError = draft ? validateMax(draft) : null;
    const singleOutcome = toSingleOutcome(added);

    const close = () => {
        reset();
        stopAdding();
    };

    const settleAdded = (results: Array<AddedWantedItem>) => {
        if (results.every(({ outcome }) => outcome === ADDED_OUTCOME)) return close();
        pickWears(toRetryWears(results, wears));
    };

    const submit = () => {
        markSubmitted();
        if (!draft || maxError) return;
        mutate(
            names.map((name) => toNewWantedItem(name, draft)),
            { onSuccess: settleAdded },
        );
    };

    return {
        item: item ? toCatalogItemView(item) : null,
        draft,
        wears: toWearChoices(wears, pickedWears),
        addLabel: describeAddButton(names.length),
        maxError: submitted ? maxError : null,
        percentageHint: describePercentage(draft?.percentage ?? ""),
        alreadyWanted: singleOutcome === "already-wanted",
        failed: singleOutcome === "failed",
        pauseFailed: singleOutcome === "not-paused",
        failures: describeAddFailures(added, wears),
        addable: isAddable(names, added),
        pending: isPending,
        changeDraft,
        pickWears,
        submit,
        close,
    };
}

export type AddWantedItemViewModel = ReturnType<typeof useAddWantedItemViewModel>;
