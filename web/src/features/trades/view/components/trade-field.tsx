import type { ReactNode } from "react";

type TradeFieldProps = { label: string; children: ReactNode };

export function TradeField({ label, children }: TradeFieldProps) {
    return (
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <dt className="text-faint">{label}</dt>
            <dd className="ml-auto text-ink">{children}</dd>
        </div>
    );
}
