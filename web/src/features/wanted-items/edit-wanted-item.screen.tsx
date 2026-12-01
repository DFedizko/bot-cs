import { EditWantedItemView } from "./view/edit-wanted-item.view";
import { useEditWantedItemViewModel } from "./view-model/useEditWantedItemViewModel";

type EditWantedItemScreenProps = { accountId: string };

export function EditWantedItemScreen({ accountId }: EditWantedItemScreenProps) {
    return <EditWantedItemView {...useEditWantedItemViewModel(accountId)} />;
}
