import { useRef } from "react";
import type { FormEvent, RefObject } from "react";
import { Button } from "@/shared/ui/components/button";
import type { EditWantedItemViewModel } from "../view-model/useEditWantedItemViewModel";
import { DialogFailure } from "./components/dialog-failure";
import { ItemHero } from "./components/item-hero";
import {
    WantedItemDialog,
    WantedItemDialogBody,
    WantedItemDialogDescription,
    WantedItemDialogFooter,
    WantedItemDialogHeader,
    WantedItemDialogTitle,
} from "./components/wanted-item-dialog";
import { WearField } from "./components/wanted-item-form";
import { WantedItemMaxFields } from "./components/wanted-item-max-fields";
import { WantedItemTags } from "./components/wanted-item-tags";

type EditWantedItemFormProps = EditWantedItemViewModel & { maxInput: RefObject<HTMLInputElement | null> };

function EditWantedItemForm({ maxInput, ...viewModel }: EditWantedItemFormProps) {
    const { item, wears, draft, maxError, percentageHint, valueUnit, noLongerWanted, failed, pending } = viewModel;
    const { changeDraft, submit, close } = viewModel;
    if (!item || !draft) return null;
    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        submit();
    };
    return (
        <form noValidate onSubmit={handleSubmit} className="flex min-w-0 flex-col">
            <WantedItemDialogHeader>
                <WantedItemDialogTitle>Edit wanted item</WantedItemDialogTitle>
                <WantedItemDialogDescription>
                    The bot bids on this item with the new max from the next auction.
                </WantedItemDialogDescription>
            </WantedItemDialogHeader>
            <WantedItemDialogBody>
                <ItemHero
                    tone={item.tone}
                    imageUrl={item.imageUrl}
                    rarity={item.weapon && `${item.rarityName} · ${item.weapon}`}
                    title={item.title}
                    detail={item.wear}
                >
                    <span className="flex gap-1 empty:hidden">
                        <WantedItemTags stattrak={item.stattrak} souvenir={item.souvenir} />
                    </span>
                </ItemHero>
                <WantedItemMaxFields
                    draft={draft}
                    error={maxError}
                    percentageHint={percentageHint}
                    valueUnit={valueUnit}
                    onChange={changeDraft}
                    inputRef={maxInput}
                />
                {wears.length > 0 && (
                    <WearField wears={wears} value={draft.wear} onChange={(wear) => changeDraft({ wear })} />
                )}
                {noLongerWanted && (
                    <DialogFailure>
                        This item is no longer in your wanted list, so there is nothing to save.
                    </DialogFailure>
                )}
                {failed && <DialogFailure>The bot couldn't save the changes. Try again in a moment.</DialogFailure>}
            </WantedItemDialogBody>
            <WantedItemDialogFooter>
                <Button type="button" variant="ghost" onClick={close}>
                    Cancel
                </Button>
                <Button type="submit" disabled={pending || noLongerWanted}>
                    Save changes
                </Button>
            </WantedItemDialogFooter>
        </form>
    );
}

export function EditWantedItemView(viewModel: EditWantedItemViewModel) {
    const maxInput = useRef<HTMLInputElement>(null);
    return (
        <WantedItemDialog
            open={viewModel.item !== null}
            onOpenChange={(open) => !open && viewModel.close()}
            initialFocus={maxInput}
        >
            <EditWantedItemForm {...viewModel} maxInput={maxInput} />
        </WantedItemDialog>
    );
}
