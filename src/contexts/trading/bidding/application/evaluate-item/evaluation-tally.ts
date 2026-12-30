export type EvaluationVerdict = "unwanted" | "skipped" | "rejected" | "approved" | "paused";

export interface EvaluationTally {
    record(verdict: EvaluationVerdict, failures?: readonly string[]): void;
}
