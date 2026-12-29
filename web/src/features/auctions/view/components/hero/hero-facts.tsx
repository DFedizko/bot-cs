import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import { describeRule } from "../../../model/card/describe-rule";
import { toFacts } from "../../../model/card/to-facts";

type HeroFactsProps = { skin: SkinInProgress };

export function HeroFacts({ skin }: HeroFactsProps) {
    return (
        <dl className="hidden flex-wrap gap-x-6 gap-y-3 border-t border-line pt-3 @xl:flex">
            {toFacts(skin).map(({ label, figure, note }) => (
                <div key={label} className="flex flex-col gap-1 whitespace-nowrap">
                    <dt className="text-note text-muted">{label}</dt>
                    <dd className="text-helper text-muted">
                        <b className="text-figure text-ink">{figure}</b> {note}
                    </dd>
                </div>
            ))}
            <div className="flex w-full items-baseline gap-2">
                <dt className="shrink-0 text-note text-muted">Why we bid</dt>
                <dd className="text-helper text-ink">{describeRule(skin.rule)}</dd>
            </div>
        </dl>
    );
}
