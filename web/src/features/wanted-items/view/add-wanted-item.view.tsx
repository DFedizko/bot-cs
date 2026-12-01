import { useRef } from "react";
import type { FormEvent, RefObject } from "react";
import { Button } from "@/shared/ui/components/button";
import type { AddWantedItemViewModel } from "../view-model/useAddWantedItemViewModel";
import { AlreadyWantedNotice } from "./components/already-wanted-notice";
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
import { WantedItemMaxFields } from "./components/wanted-item-max-fields";
import { WantedItemTags } from "./components/wanted-item-tags";
import { StartEnabledField, WearField } from "./components/wanted-item-form";

const WEAR_HINT = "Prefilled from the item";

type AddWantedItemFormProps = AddWantedItemViewModel & { maxInput: RefObject<HTMLInputElement | null> };

function AddWantedItemForm({ maxInput, ...viewModel }: AddWantedItemFormProps) {
    const { item, draft, maxError, percentageHint, valueUnit, alreadyWanted, failed, pauseFailed, pending } = viewModel;
    const { changeDraft, submit, close } = viewModel;
    if (!item || !draft) return null;
    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        submit();
    };
    return (
        <form noValidate onSubmit={handleSubmit} className="flex min-w-0 flex-col">
            <WantedItemDialogHeader>
                <WantedItemDialogTitle>Add wanted item</WantedItemDialogTitle>
                <WantedItemDialogDescription>
                    The bot will bid on this item in CSGOEmpire auctions.
                </WantedItemDialogDescription>
            </WantedItemDialogHeader>
            <WantedItemDialogBody>
                {alreadyWanted && <AlreadyWantedNotice />}
                <ItemHero
                    tone={item.tone}
                    imageUrl={item.imageUrl}
                    rarity={`${item.rarity} · ${item.weapon}`}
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
                {item.wear && (
                    <WearField
                        wears={[item.wear]}
                        value={draft.wear}
                        hint={WEAR_HINT}
                        onChange={(wear) => changeDraft({ wear })}
                    />
                )}
                <StartEnabledField value={draft.enabled} onChange={(enabled) => changeDraft({ enabled })} />
                {pauseFailed && (
                    <DialogFailure>
                        Added, but the bot couldn't pause it: it is bidding now. Pause it from the list.
                    </DialogFailure>
                )}
                {failed && <DialogFailure>The bot couldn't add this item. Try again in a moment.</DialogFailure>}
            </WantedItemDialogBody>
            <WantedItemDialogFooter>
                <Button type="button" variant="ghost" onClick={close}>
                    Cancel
                </Button>
                <Button type="submit" disabled={pending || alreadyWanted || pauseFailed}>
                    Add wanted item
                </Button>
            </WantedItemDialogFooter>
        </form>
    );
}

export function AddWantedItemView(viewModel: AddWantedItemViewModel) {
    const maxInput = useRef<HTMLInputElement>(null);
    return (
        <WantedItemDialog
            open={viewModel.item !== null}
            onOpenChange={(open) => !open && viewModel.close()}
            initialFocus={maxInput}
        >
            <AddWantedItemForm {...viewModel} maxInput={maxInput} />
        </WantedItemDialog>
    );
}
