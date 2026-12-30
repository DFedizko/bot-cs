import { formatCycleTime } from "./format-cycle-time";

const MINUTE_MS = 60_000;
const UNDER_A_MINUTE = "<1m";

export const formatTimeLeft = (leftMs: number): string =>
    `${leftMs < MINUTE_MS ? UNDER_A_MINUTE : formatCycleTime(leftMs)} left`;
