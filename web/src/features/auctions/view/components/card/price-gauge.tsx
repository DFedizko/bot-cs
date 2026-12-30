import type { CSSProperties } from "react";
import { cn } from "@/shared/lib/cn";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import { toGauge } from "../../../model/card/to-gauge";

type PriceGaugeProps = { skin: SkinInProgress; fillClass: string };

const NO_MAXIMUM = "No maximum known";

export function PriceGauge({ skin, fillClass }: PriceGaugeProps) {
    const gauge = toGauge(skin);
    if (!gauge) return <p className="min-w-0 flex-1 truncate text-note text-muted">{NO_MAXIMUM}</p>;
    return (
        <div className="flex min-w-0 flex-1 flex-col gap-3">
            <span aria-hidden className="relative h-1 rounded-full bg-line-strong">
                <i
                    style={{ "--fill": gauge.fill } as CSSProperties}
                    className={cn("block h-full line-fill rounded-full", fillClass)}
                />
                <i className="absolute -top-1 right-0 h-3 w-px bg-ink" />
            </span>
            <p className="flex flex-wrap justify-between gap-x-2 text-note whitespace-nowrap text-muted">
                <span className="text-ink">{gauge.room}</span>
                <span>{gauge.max}</span>
            </p>
        </div>
    );
}
