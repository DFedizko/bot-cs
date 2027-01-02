import type { CSSProperties } from "react";
import { cn } from "@/shared/lib/cn";
import { WEARS } from "@/shared/model/wear/wears";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";

type WearBarProps = { details: SkinInProgress["details"]; hasScale?: boolean };

const WIDTHS = [7, 8, 23, 7, 55];
const NO_FLOAT = "No float given";
const NO_WEAR = "Wear not given";
const DIGITS = 7;

const markerAt = (wear: number) => ({ "--wear": wear }) as CSSProperties;

export function WearBar({ details, hasScale = false }: WearBarProps) {
    const wearName = details?.wearName ?? null;
    const wearFloat = details?.wearFloat ?? null;
    return (
        <div className="flex flex-col gap-2">
            <p className="flex items-baseline justify-between gap-2 text-note whitespace-nowrap text-muted">
                <span>{wearName ?? (wearFloat === null && NO_WEAR)}</span>
                {wearFloat === null ? NO_FLOAT : <b className="text-key text-ink">{wearFloat.toFixed(DIGITS)}</b>}
            </p>
            <div aria-hidden className="relative flex h-1 gap-px">
                {WEARS.map((wear, index) => (
                    <i
                        key={wear}
                        style={{ flex: WIDTHS[index] }}
                        className={cn("rounded-full bg-line-strong", wear === wearName && "bg-faint")}
                    />
                ))}
                {wearFloat !== null && (
                    <i
                        style={markerAt(wearFloat)}
                        className="absolute -top-1 wear-marker h-3 w-px rounded-full bg-ink"
                    />
                )}
            </div>
            {hasScale && (
                <p aria-hidden className="flex justify-between text-key text-muted">
                    <span>0</span>
                    <span>1</span>
                </p>
            )}
        </div>
    );
}
