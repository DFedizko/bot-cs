import { cn } from "@/shared/lib/cn";
import type { TonedText } from "../../model/toned-value";
import { NoValue } from "./no-value";
import { TONE_CLASSES } from "@/shared/ui/components/tone-classes";

type TradeTonedTextProps = { value: TonedText | null };

export function TradeTonedText({ value }: TradeTonedTextProps) {
    if (!value) return <NoValue />;
    return <span className={cn("font-mono", value.tone && TONE_CLASSES[value.tone])}>{value.text}</span>;
}
