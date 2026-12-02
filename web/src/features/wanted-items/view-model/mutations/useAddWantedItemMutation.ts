import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AddOutcome } from "../../model/add-outcome";
import type { AddedWantedItem } from "../../model/added-wanted-item";
import { isAlreadyWanted } from "../../model/is-already-wanted";
import type { NewWantedItem } from "../../model/new-wanted-item";
import type { WantedItemsService } from "../ports/wanted-items.service";
import { wantedItemsKey } from "../queries/wanted-items-key";

export function useAddWantedItemMutation(service: WantedItemsService, accountId: string) {
    const queryClient = useQueryClient();

    const pauseAdded = (name: string): Promise<AddOutcome> =>
        service.setEnabled(accountId, name, false).then(
            () => "added",
            () => "not-paused",
        );

    const rejectedOutcome = (error: unknown): AddOutcome => (isAlreadyWanted(error) ? "already-wanted" : "failed");

    const addItem = async (item: NewWantedItem): Promise<AddOutcome> => {
        await service.add(accountId, item);
        return item.enabled ? "added" : pauseAdded(item.name);
    };

    const addOne = async (item: NewWantedItem): Promise<AddedWantedItem> => ({
        name: item.name,
        outcome: await addItem(item).catch(rejectedOutcome),
    });

    return useMutation({
        mutationFn: (items: ReadonlyArray<NewWantedItem>) => Promise.all(items.map(addOne)),
        onSettled: () => queryClient.invalidateQueries({ queryKey: wantedItemsKey(accountId) }),
    });
}
