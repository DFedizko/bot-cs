import NumberFlow from "@number-flow/react";
import type { SummaryCard } from "../../model/summary-card";

const LOCALE = "en-US";

type SummaryCardFigureProps = { parts: SummaryCard["parts"] };

export function SummaryCardFigure({ parts }: SummaryCardFigureProps) {
    return (
        <span aria-hidden className="inline-flex items-baseline gap-2">
            {parts.map(({ value, format, prefix, suffix }, index) => (
                <NumberFlow
                    key={index}
                    value={value}
                    format={format}
                    prefix={prefix}
                    suffix={suffix}
                    locales={LOCALE}
                    willChange
                />
            ))}
        </span>
    );
}
