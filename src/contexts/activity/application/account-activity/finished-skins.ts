import type { ItemDetails } from "@/contexts/shared-kernel/events/item-details";
import { DetailsFiller } from "./details-filler";
import type { ItemIdentity } from "./skin-card";
import { SkinStep, type StepName } from "./skin-step";

export type FinishedSkin = ItemIdentity & {
    details: ItemDetails | null;
    result: StepName;
    priceCents: number | null;
    profitCents: number | null;
    endedAt: number;
};

export class FinishedSkins {
    private static readonly LIMIT = 30;
    private newestFirst: readonly FinishedSkin[] = [];

    find(itemId: string): FinishedSkin | undefined {
        return this.newestFirst.find((skin) => skin.itemId === itemId);
    }

    hasEndedBefore(step: SkinStep, itemId: string): boolean {
        const skin = this.find(itemId);
        return skin !== undefined && step.isLateAfter(new SkinStep(skin.result, skin.endedAt));
    }

    put(skin: FinishedSkin): void {
        this.remove(skin.itemId);
        this.newestFirst = [skin, ...this.newestFirst]
            .toSorted((first, second) => second.endedAt - first.endedAt)
            .slice(0, FinishedSkins.LIMIT);
    }

    learn(itemId: string, found: ItemDetails | null): void {
        this.newestFirst = this.newestFirst.map((skin) =>
            skin.itemId === itemId ? { ...skin, details: DetailsFiller.fill(skin.details, found) } : skin,
        );
    }

    remove(itemId: string): void {
        this.newestFirst = this.newestFirst.filter((skin) => skin.itemId !== itemId);
    }

    toPrimitives(): readonly FinishedSkin[] {
        return this.newestFirst;
    }
}
