import type { Query } from "@tanstack/react-query";

const ACCOUNT_KEY_INDEX = 1;

export const keepSameAccount =
    (accountId: string) =>
    <TData>(previous: TData | undefined, previousQuery: Query<TData> | undefined) =>
        previousQuery?.queryKey[ACCOUNT_KEY_INDEX] === accountId ? previous : undefined;
