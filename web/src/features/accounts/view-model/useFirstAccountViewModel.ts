import { useCurrencyPreferenceStore } from "@/shared/lib/store/currency-preference.store";
import { useAccountsService } from "./ports/accounts.service";
import { useAccountsQuery } from "./queries/useAccountsQuery";
import { toQueryStatus } from "../model/to-query-status";

export type FirstAccountViewModel =
    { status: "loading" | "error" | "empty"; accountId?: never } | { status: "ready"; accountId: string };

export function useFirstAccountViewModel(): FirstAccountViewModel {
    const currency = useCurrencyPreferenceStore((state) => state.currency);
    const query = useAccountsQuery(useAccountsService(), currency);
    const status = toQueryStatus(query);
    if (status !== "ready") return { status };
    const first = query.data?.at(0);
    return first ? { status, accountId: first.id } : { status: "empty" };
}
