import { Info } from "lucide-react";
import { useId } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/components/popover";

const HOVER_DELAY_MS = 0;

type SummaryCardNoteProps = { label: string; note: string };

export function SummaryCardNote({ label, note }: SummaryCardNoteProps) {
    const noteId = useId();
    return (
        <Popover>
            <PopoverTrigger
                openOnHover
                delay={HOVER_DELAY_MS}
                aria-label={`About ${label}`}
                aria-describedby={noteId}
                className="touch-target relative -m-1 shrink-0 rounded-sm p-1 text-faint outline-none hover:text-ink focus-visible:text-ink focus-visible:ring-2 focus-visible:ring-ring"
            >
                <Info aria-hidden className="size-3" />
            </PopoverTrigger>
            <span id={noteId} className="sr-only">
                {note}
            </span>
            <PopoverContent side="top" className="gap-0 px-2 py-1 text-helper text-ink">
                {note}
            </PopoverContent>
        </Popover>
    );
}
