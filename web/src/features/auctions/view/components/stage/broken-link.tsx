import karambit from "@/shared/ui/assets/karambit.svg";
import coin from "@/shared/ui/assets/csgoempire-coin.png";
import { Monitor } from "lucide-react";
import type { PageStatus } from "../../../model/live/to-page-status";

type BrokenLinkProps = { lost: Extract<PageStatus, { kind: "lost" }>["lost"] };

const NODE = "grid size-14 shrink-0 place-items-center rounded-full border-2";

export function BrokenLink({ lost }: BrokenLinkProps) {
    return (
        <span aria-hidden className="flex w-72 max-w-full items-center">
            <span className={`${NODE} border-ink`}>
                {lost === "bot" ? (
                    <Monitor className="size-6 text-ink" />
                ) : (
                    <img src={karambit} alt="" className="w-8 contour-mark" />
                )}
            </span>
            <i className="thin-line flex-1 bg-ink" />
            <i className="h-8 thin-cut rotate-12 bg-warning" />
            <i className="w-8" />
            <i className="h-8 thin-cut rotate-12 bg-warning" />
            <i className="thin-line flex-1 bg-line-strong" />
            <span className={`${NODE} border-line-strong`}>
                {lost === "bot" ? (
                    <img src={karambit} alt="" className="w-8 opacity-60 contour-mark" />
                ) : (
                    <img src={coin} alt="" className="size-12 opacity-80" />
                )}
            </span>
        </span>
    );
}
