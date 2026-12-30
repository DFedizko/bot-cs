import type { PageStatus } from "../../../model/live/to-page-status";

type StatusWords = { dot: string; prompt: string; doing: string };

const describeWatch = (count: number | null) =>
    count === null ? "watching new listings" : `watching ${count} ${count === 1 ? "item" : "items"}`;

export function readTerminalStatus(status: PageStatus, watchedCount: number | null): StatusWords {
    if (status.kind === "connecting") return { dot: "bg-faint", prompt: "text-accent", doing: "opening live auctions" };
    if (status.kind === "live")
        return { dot: "bg-positive", prompt: "text-accent", doing: describeWatch(watchedCount) };
    if (status.kind === "returning") return { dot: "bg-faint", prompt: "text-accent", doing: "reconnecting" };
    const attempt = status.attempt === null ? "" : `, try ${status.attempt}`;
    return { dot: "bg-warning", prompt: "text-warning", doing: `reconnecting${attempt}` };
}
