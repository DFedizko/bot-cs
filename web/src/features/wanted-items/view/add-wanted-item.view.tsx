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
import { StartEnabledField } from "./components/wanted-item-form";
import { VersionPicker } from "./components/version-picker";

type AddWantedItemFormProps = AddWantedItemViewModel & { maxInput: RefObject<HTMLInputElement | null> };

function AddWantedItemForm({ maxInput, ...viewModel }: AddWantedItemFormProps) {
    const {
        item,
        draft,
        phases,
        wears,
        checkingWears,
        addLabel,
        maxError,
        percentageHint,
        alreadyWanted,
        failed,
        pauseFailed,
    } = viewModel;
    const { failures, addable, pending, changeDraft, pickPhases, pickWears, submit, close } = viewModel;
    if (!item || !draft) return null;
    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        submit();
    };
    return (
        <form noValidate onSubmit={handleSubmit} className="flex min-w-0 flex-col">
            <WantedItemDialogHeader>
                <WantedItemDialogTitle>Add wanted item</WantedItemDialogTitle>
                <WantedItemDialogDescription>The bot will bid on this item in auctions.</WantedItemDialogDescription>
            </WantedItemDialogHeader>
            <WantedItemDialogBody>
                {alreadyWanted && <AlreadyWantedNotice />}
                <ItemHero
                    tone={item.tone}
                    imageUrl={item.imageUrl}
                    rarity={item.caption}
                    title={item.title}
                    detail={item.wear}
                >
                    <span className="flex gap-1 empty:hidden">
                        <WantedItemTags stattrak={item.stattrak} souvenir={item.souvenir} phase={item.phase} />
                    </span>
                </ItemHero>
                <VersionPicker
                    phases={phases}
                    wears={wears}
                    checking={checkingWears}
                    onPhasesChange={pickPhases}
                    onWearsChange={pickWears}
                />
                <WantedItemMaxFields
                    draft={draft}
                    error={maxError}
                    percentageHint={percentageHint}
                    onChange={changeDraft}
                    inputRef={maxInput}
                />
                <StartEnabledField value={draft.enabled} onChange={(enabled) => changeDraft({ enabled })} />
                {pauseFailed && (
                    <DialogFailure>
                        Added, but the bot couldn't pause it: it is bidding now. Pause it from the list.
                    </DialogFailure>
                )}
                {failed && <DialogFailure>The bot couldn't add this item. Try again in a moment.</DialogFailure>}
                {failures && <DialogFailure>{failures}</DialogFailure>}
            </WantedItemDialogBody>
            <WantedItemDialogFooter>
                <Button type="button" variant="ghost" onClick={close}>
                    Cancel
                </Button>
                <Button type="submit" disabled={pending || !addable}>
                    {addLabel}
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
