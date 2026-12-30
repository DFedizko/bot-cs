import type { LivePage } from "./live-page";

export type PageStatus =
    | { kind: "connecting" }
    | { kind: "returning"; since: number }
    | { kind: "live" }
    | { kind: "lost"; lost: "bot" | "marketplace"; since: number; attempt: number | null };

export function toPageStatus({ activity, link }: Pick<LivePage, "activity" | "link">): PageStatus {
    if (link.status === "lost") return { kind: "lost", lost: "bot", since: link.since, attempt: link.attempt };
    if (link.status === "returning" && activity?.connection?.isConnected !== false)
        return { kind: "returning", since: link.since };
    if (link.status === "connecting" || !activity?.connection) return { kind: "connecting" };
    const { isConnected, since, attempt } = activity.connection;
    return isConnected ? { kind: "live" } : { kind: "lost", lost: "marketplace", since, attempt };
}
