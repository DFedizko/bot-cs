import { isEnding } from "../activity/is-ending";
import type { SkinInProgress } from "../activity/skin-in-progress";

export const isAuctionRunning = ({ stage, step }: Pick<SkinInProgress, "stage" | "step">): boolean =>
    stage === "bidding" && step !== "won" && !isEnding(step);
