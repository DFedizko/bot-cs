import { ValueObject } from "@/packages/building-blocks/value-object";
import { DopplerPhase } from "./doppler-phase";

type PhasedName = { itemName: string; phase: DopplerPhase | null };

export class PhasedItemName extends ValueObject<PhasedName> {
    private static readonly PHASED = /^(?<itemName>.+ \| (?<finish>Doppler|Gamma Doppler) \([^)]+\)) - (?<phase>.+)$/;
    private static readonly NUMBERED_PHASES = [
        DopplerPhase.PHASE_1,
        DopplerPhase.PHASE_2,
        DopplerPhase.PHASE_3,
        DopplerPhase.PHASE_4,
    ];
    private static readonly PHASES_BY_FINISH: ReadonlyMap<string, readonly DopplerPhase[]> = new Map([
        [
            "Doppler",
            [...PhasedItemName.NUMBERED_PHASES, DopplerPhase.RUBY, DopplerPhase.SAPPHIRE, DopplerPhase.BLACK_PEARL],
        ],
        ["Gamma Doppler", [...PhasedItemName.NUMBERED_PHASES, DopplerPhase.EMERALD]],
    ]);

    static read(marketHashName: string): PhasedItemName {
        const { itemName, finish, phase } = PhasedItemName.PHASED.exec(marketHashName)?.groups ?? {};
        const known = PhasedItemName.PHASES_BY_FINISH.get(finish)?.find((name) => name === phase);
        return new PhasedItemName(known ? { itemName, phase: known } : { itemName: marketHashName, phase: null });
    }

    getItemName(): string {
        return this.value.itemName;
    }

    getPhase(): DopplerPhase | null {
        return this.value.phase;
    }
}
