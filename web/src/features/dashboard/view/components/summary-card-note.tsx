import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/components/tooltip";

type SummaryCardNoteProps = { label: string; note: string };

export function SummaryCardNote({ label, note }: SummaryCardNoteProps) {
    return (
        <Tooltip>
            <TooltipTrigger
                aria-label={`About ${label}`}
                className="shrink-0 rounded-sm text-faint outline-none hover:text-ink focus-visible:text-ink"
            >
                <Info aria-hidden className="size-3" />
            </TooltipTrigger>
            <TooltipContent>{note}</TooltipContent>
        </Tooltip>
    );
}
