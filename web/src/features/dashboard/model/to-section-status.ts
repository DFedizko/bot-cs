import type { SectionStatus } from "./section-status";

export type QueryState = { isPending: boolean; isError: boolean };

export function toSectionStatus({ isPending, isError }: QueryState): SectionStatus {
    if (isPending) return "loading";
    return isError ? "error" : "ready";
}
