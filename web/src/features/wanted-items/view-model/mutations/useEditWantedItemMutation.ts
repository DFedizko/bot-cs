import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { WantedItemChanges } from "../../model/wanted-item-changes";
import type { WantedItemsService } from "../ports/wanted-items.service";
import { wantedItemsKey } from "../queries/wanted-items-key";

type Edit = { name: string; changes: WantedItemChanges };

export function useEditWantedItemMutation(service: WantedItemsService, accountId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ name, changes }: Edit) => service.edit(accountId, name, changes),
        onSettled: () => queryClient.invalidateQueries({ queryKey: wantedItemsKey(accountId) }),
    });
}
