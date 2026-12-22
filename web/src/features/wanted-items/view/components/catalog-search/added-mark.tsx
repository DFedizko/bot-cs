import { Check } from "lucide-react";
import { MoneyAmount } from "@/shared/ui/components/money-amount";
import type { AddedMark as AddedMarkModel } from "../../../model/added-mark";

type AddedMarkProps = { mark: AddedMarkModel };

const ADDED = "Added";
const ADDED_PAUSED = "Added · Paused";

export function AddedMark({ mark }: AddedMarkProps) {
    return (
        <span className="inline-flex shrink-0 items-center gap-1 text-muted">
            <Check aria-hidden className="size-3 text-primary" />
            {mark.paused ? ADDED_PAUSED : ADDED} · Max
            <MoneyAmount money={{ text: mark.max.value, coin: mark.max.coin }} />
        </span>
    );
}
