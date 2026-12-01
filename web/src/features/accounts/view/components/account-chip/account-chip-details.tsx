import type { AccountSummary } from "../../../model/account-summary";
import { MoneyAmount } from "@/shared/ui/components/money-amount";

type AccountChipDetailsProps = { account: AccountSummary };

export function AccountChipDetails({ account }: AccountChipDetailsProps) {
    return (
        <span className="flex min-w-0 flex-1 flex-col gap-1 text-left">
            <span className="truncate text-field-label text-ink">
                {account.name} <span className="font-mono text-xs text-muted">#{account.id}</span>
            </span>
            <MoneyAmount money={account.balance} className="text-key text-muted" />
        </span>
    );
}
