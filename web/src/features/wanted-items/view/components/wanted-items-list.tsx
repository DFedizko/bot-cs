import { ItemTag } from "@/shared/ui/components/item-tag";
import { WearPill } from "@/shared/ui/components/wear-pill";
import type { WantedItemView } from "../../model/wanted-item-view";
import { ITEM_IMAGE_SIZE } from "./item-image-size";
import { ItemActionsMenu } from "./item-actions-menu";
import { MaxBadgeNote } from "./max-badge";
import { MissingPhaseNote } from "./missing-phase-note";
import { PausedMark } from "./paused-mark";
import { WantedItemMax } from "./wanted-item-max";
import {
    WantedItemRow,
    WantedItemRowCaption,
    WantedItemRowCell,
    WantedItemRowDetails,
    WantedItemRowImage,
    WantedItemRowName,
    WantedItemRowTile,
    WantedItemRowTitle,
} from "./wanted-item-row";
import { WantedItemSwitch } from "./wanted-item-switch";
import { WantedItemTags } from "./wanted-item-tags";

type WantedItemsListProps = {
    items: Array<WantedItemView>;
    onToggle: (name: string, enabled: boolean) => void;
    onEdit: (name: string) => void;
    onRemove: (item: WantedItemView) => void;
};

const NO_CATALOG = "No catalog data";

export function WantedItemsList({ items, onToggle, onEdit, onRemove }: WantedItemsListProps) {
    return (
        <ul aria-label="Wanted items" className="@container flex flex-col rounded-lg border border-b-0 border-line">
            {items.map((item) => (
                <li key={item.name}>
                    <WantedItemRow name={item.name} enabled={item.enabled}>
                        <WantedItemRowTile tone={item.enabled ? item.tone : null}>
                            <WantedItemRowImage src={item.imageUrl} size={ITEM_IMAGE_SIZE} />
                        </WantedItemRowTile>
                        <WantedItemRowName>
                            <WantedItemRowTitle>{item.shortName}</WantedItemRowTitle>
                            <div className="flex items-center gap-2">
                                <WantedItemRowCaption tone={item.tone}>
                                    {item.rarityName ?? item.kind ?? NO_CATALOG}
                                </WantedItemRowCaption>
                                {item.phase && <ItemTag kind="phase">{item.phase}</ItemTag>}
                            </div>
                            {item.lacksPhase && <MissingPhaseNote />}
                        </WantedItemRowName>
                        <WantedItemRowDetails>
                            <WantedItemRowCell className="@4xl:w-30">
                                {!item.enabled && <PausedMark />}
                                <WantedItemTags stattrak={item.stattrak} souvenir={item.souvenir} />
                            </WantedItemRowCell>
                            <WantedItemRowCell className="group-data-[enabled=false]/item:opacity-45 @4xl:w-35">
                                {item.wear && <WearPill>{item.wear}</WearPill>}
                            </WantedItemRowCell>
                            <WantedItemRowCell className="@4xl:w-42">
                                <WantedItemMax max={item.max}>
                                    {item.max.relative && <MaxBadgeNote>vs rec.</MaxBadgeNote>}
                                </WantedItemMax>
                            </WantedItemRowCell>
                        </WantedItemRowDetails>
                        <WantedItemRowCell className="@4xl:w-18">
                            <WantedItemSwitch name={item.name} enabled={item.enabled} onToggle={onToggle} />
                        </WantedItemRowCell>
                        <ItemActionsMenu
                            itemName={item.name}
                            onEdit={() => onEdit(item.name)}
                            onRemove={() => onRemove(item)}
                        />
                    </WantedItemRow>
                </li>
            ))}
        </ul>
    );
}
