import type { Currency } from "@/shared/model/currency/currency";
import type { BucketSize } from "./bucket-size";

export type ProfitBucket = { bucket: string; profitCents: number };

export type ProfitTimeline = { bucketSize: BucketSize; buckets: ReadonlyArray<ProfitBucket>; currency: Currency };
