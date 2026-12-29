export type StateIcon =
    "matched" | "leading" | "outbid" | "counter" | "refused" | "won" | "lost" | "left" | "direct" | "waiting" | "sold";
export type StateTone = "us" | "against" | "stopped" | "quiet" | "profit";
export type CardState = { icon: StateIcon; label: string; tone: StateTone };
