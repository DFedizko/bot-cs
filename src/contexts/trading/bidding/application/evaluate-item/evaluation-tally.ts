export type EvaluationVerdict = "unwanted" | "skipped" | "rejected" | "approved";

export interface EvaluationTally {
    record(verdict: EvaluationVerdict, failures?: readonly string[]): void;
}
