import type { ItemDetails } from "@/contexts/shared-kernel/domain/item-details";
import { Specification } from "@/packages/building-blocks/specification";

export class HasSpecialDetails extends Specification<ItemDetails> {
    isSatisfiedBy({ fadePercentage, bluePercentage, stickers, charms, phase }: ItemDetails): boolean {
        const applied = [...(stickers ?? []), ...(charms ?? [])];
        return applied.length > 0 || [fadePercentage, bluePercentage, phase].some((detail) => detail !== null);
    }
}
