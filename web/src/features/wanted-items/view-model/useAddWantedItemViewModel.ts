import type { AddedWantedItem } from "../model/added-wanted-item";
import { describeAddButton } from "../model/describe-add-button";
import { describeAddFailures } from "../model/describe-add-failures";
import { describePercentage } from "../model/describe-percentage";
import { dropSettled } from "../model/drop-settled";
import { keepPickedPhases } from "../model/keep-picked-phases";
import { pickNamesToAdd } from "../model/pick-names-to-add";
import { toCatalogItemView } from "../model/to-catalog-item-view";
import { toNewWantedItem } from "../model/to-new-wanted-item";
import { toPhaseChoices } from "../model/to-phase-choices";
import { toSettledNames } from "../model/to-settled-names";
import { toSingleOutcome } from "../model/to-single-outcome";
import { toVersions } from "../model/to-versions";
import { toWearChoices } from "../model/to-wear-choices";
import { validateMax } from "../model/validate-max";
import { useAddWantedItemMutation } from "./mutations/useAddWantedItemMutation";
import { useCatalogService } from "./ports/catalog.service";
import { useWantedItemsService } from "./ports/wanted-items.service";
import { useAddWantedItemStore } from "./ports/store/add-wanted-item.store";
import { useCatalogWearsQuery } from "./queries/useCatalogWearsQuery";

const NOTHING_ADDED: Array<AddedWantedItem> = [];
const ADDED_OUTCOME = "added";

export function useAddWantedItemViewModel(accountId: string) {
    const item = useAddWantedItemStore((state) => state.item);
    const draft = useAddWantedItemStore((state) => state.draft);
    const submitted = useAddWantedItemStore((state) => state.submitted);
    const pickedPhases = useAddWantedItemStore((state) => state.pickedPhases);
    const pickedWears = useAddWantedItemStore((state) => state.pickedWears);
    const changeDraft = useAddWantedItemStore((state) => state.changeDraft);
    const settledNames = useAddWantedItemStore((state) => state.settledNames);
    const pickPhases = useAddWantedItemStore((state) => state.pickPhases);
    const pickWears = useAddWantedItemStore((state) => state.pickWears);
    const settleNames = useAddWantedItemStore((state) => state.settleNames);
    const markSubmitted = useAddWantedItemStore((state) => state.markSubmitted);
    const stopAdding = useAddWantedItemStore((state) => state.stopAdding);
    const wearsQuery = useCatalogWearsQuery(useCatalogService(), item?.marketHashName ?? null);
    const { mutate, isPending, data, reset } = useAddWantedItemMutation(useWantedItemsService(), accountId);
    const versions = toVersions(wearsQuery.data);
    const offered = item ? keepPickedPhases(item, versions, pickedPhases) : [];
    const added = data ?? NOTHING_ADDED;
    const pickedName = item?.marketHashName ?? "";
    const names = item ? pickNamesToAdd(item, offered, pickedWears) : [];
    const unsettled = dropSettled(names, settledNames);
    const maxError = draft ? validateMax(draft) : null;
    const singleOutcome = toSingleOutcome(added, pickedName);

    const close = () => {
        reset();
        stopAdding();
    };

    const settleAdded = (results: Array<AddedWantedItem>) => {
        if (results.every(({ outcome }) => outcome === ADDED_OUTCOME)) return close();
        settleNames(toSettledNames(results));
    };

    const submit = () => {
        markSubmitted();
        if (!draft || maxError || unsettled.length === 0) return;
        mutate(
            unsettled.map((name) => toNewWantedItem(name, draft)),
            { onSuccess: settleAdded },
        );
    };

    return {
        item: item ? toCatalogItemView(item) : null,
        draft,
        phases: toPhaseChoices(versions, pickedPhases),
        wears: toWearChoices(offered, pickedWears),
        checkingWears: wearsQuery.isLoading,
        addLabel: describeAddButton(unsettled.length || names.length),
        maxError: submitted ? maxError : null,
        percentageHint: describePercentage(draft?.percentage ?? ""),
        alreadyWanted: singleOutcome === "already-wanted",
        failed: singleOutcome === "failed",
        pauseFailed: singleOutcome === "not-paused",
        failures: describeAddFailures(added, versions, pickedName),
        addable: unsettled.length > 0,
        pending: isPending,
        changeDraft,
        pickPhases,
        pickWears,
        submit,
        close,
    };
}

export type AddWantedItemViewModel = ReturnType<typeof useAddWantedItemViewModel>;
