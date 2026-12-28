import { Check } from "lucide-react";
import { MoneyAmount } from "@/shared/ui/components/money-amount";
import type { AddedMark as AddedMarkModel } from "../../../model/added-mark";

type AddedMarkProps = { mark: AddedMarkModel };

const ADDED = "Added";
const PAUSED = "Paused";

export function AddedMark({ mark }: AddedMarkProps) {
    return (
        <span className="inline-flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-muted sm:shrink-0">
            <Check aria-hidden className="size-3 text-primary" />
            <span className="max-sm:sr-only">{ADDED} · </span>
            {mark.paused && `${PAUSED} · `}Max
            <MoneyAmount money={{ text: mark.max.value, coin: mark.max.coin }} />
        </span>
    );
}
