import type { CSSProperties } from "react";
import { cn } from "@/shared/lib/cn";
import type { SkinInProgress } from "../../../model/activity/skin-in-progress";
import { formatCoins } from "../../../model/card/format-coins";
import { toLadderSteps } from "../../../model/card/to-ladder-steps";
import type { LadderStep, LadderWho } from "../../../model/card/to-ladder-steps";

type BidLadderProps = { skin: SkinInProgress; isFresh: boolean };

const WIDE_STEPS = 6;
const NARROW_STEPS = 4;
const NO_BIDS = "No price known yet";
const LINES: Readonly<Record<LadderWho, string>> = {
    opening: "bg-faint",
    us: "bg-accent",
    other: "bg-faint",
    outbid: "bg-warning",
};
const WORDS: Readonly<Record<LadderWho, string>> = {
    opening: "text-muted",
    us: "text-accent",
    other: "text-muted",
    outbid: "text-warning",
};

const placeOf = ({ from, level }: LadderStep) => ({ "--from": from, "--level": level }) as CSSProperties;

export function BidLadder({ skin, isFresh }: BidLadderProps) {
    const steps = toLadderSteps(skin, WIDE_STEPS);
    const lastIndex = steps.length - 1;
    return (
        <div className="relative flex min-h-32 flex-1 flex-col">
            {skin.maxCents !== null && (
                <p className="flex items-center gap-3 text-field-label whitespace-nowrap text-ink">
                    Our maximum {formatCoins(skin.maxCents)}
                    <i aria-hidden className="flex-1 border-t border-dashed border-muted" />
                </p>
            )}
            {steps.length === 0 && <p className="mt-3 text-helper text-muted">{NO_BIDS}</p>}
            <ol aria-label="Latest bids" className="relative mr-2 mb-1 flex flex-1">
                {steps.map((step, index) => (
                    <li
                        key={step.priceCents}
                        style={placeOf(step)}
                        className={cn(
                            "relative min-w-0 flex-1",
                            index < steps.length - NARROW_STEPS && "@max-3xl:hidden",
                        )}
                    >
                        <i
                            aria-hidden
                            className={cn(
                                "absolute ladder-rise left-0",
                                LINES[step.who],
                                isFresh && index === lastIndex && "ladder-climb",
                            )}
                        />
                        <i
                            aria-hidden
                            className={cn(
                                "absolute inset-x-0 ladder-run",
                                LINES[step.who],
                                isFresh && index === lastIndex && "ladder-advance",
                            )}
                        />
                        <b
                            className={cn(
                                "absolute inset-x-0 ladder-price text-center text-key text-muted",
                                (step.who === "us" || index === lastIndex) && "text-ink",
                                step.who === "outbid" && "text-warning",
                            )}
                        >
                            {formatCoins(step.priceCents)}
                        </b>
                        <span className={cn("absolute inset-x-0 ladder-who text-center text-note", WORDS[step.who])}>
                            {step.label}
                        </span>
                        {index === lastIndex && (
                            <i aria-hidden className={cn("absolute ladder-dot size-2 rounded-full", LINES[step.who])}>
                                <i className={cn("absolute inset-0 ladder-pulse rounded-full", LINES[step.who])} />
                            </i>
                        )}
                    </li>
                ))}
            </ol>
        </div>
    );
}
