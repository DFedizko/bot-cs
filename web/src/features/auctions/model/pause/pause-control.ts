import type { BiddingPause } from "./bidding-pause";

export type PauseControl = {
    pause: BiddingPause | null;
    isChanging: boolean;
    isBotLost: boolean;
    isUnreadable: boolean;
    refused: "pause" | "resume" | null;
    change: () => void;
};
