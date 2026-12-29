import type { DopplerPhase } from "@/shared/model/doppler-phase/doppler-phase";
import type { Wear } from "@/shared/model/wear/wear";
import type { PhaseChoice } from "../../../model/phase-choice";
import type { WearChoice } from "../../../model/wear-choice";
import { ChoiceGroup } from "./choice-group";

type VersionPickerProps = {
    phases: Array<PhaseChoice>;
    wears: Array<WearChoice>;
    checking: boolean;
    onPhasesChange: (phases: Array<DopplerPhase>) => void;
    onWearsChange: (wears: Array<Wear>) => void;
};

export function VersionPicker({ phases, wears, checking, onPhasesChange, onWearsChange }: VersionPickerProps) {
    if (checking)
        return (
            <p role="status" className="text-xs text-muted">
                Checking which wears exist…
            </p>
        );
    if (phases.length === 0 && wears.length === 0) return null;
    return (
        <section className="flex flex-col gap-3">
            <ChoiceGroup
                label="Phases"
                values={phases.map(({ phase }) => phase)}
                picked={phases.filter(({ picked }) => picked).map(({ phase }) => phase)}
                onChange={onPhasesChange}
            />
            <ChoiceGroup
                label="Wears"
                values={wears.map(({ wear }) => wear)}
                picked={wears.filter(({ picked }) => picked).map(({ wear }) => wear)}
                onChange={onWearsChange}
            />
            <span className="text-xs text-muted">
                {phases.length > 0
                    ? "Each phase in each wear becomes its own wanted item, with the same max."
                    : "Each wear becomes its own wanted item, with the same max."}
            </span>
        </section>
    );
}
