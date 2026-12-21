import type { UserCurrency } from "@/contexts/shared-kernel/domain/user-currency";
import type { BucketSize } from "../time-bucket";

export type ProfitBucketDto = {
    bucket: string;
    profitCents: number;
};

export type ShowProfitOverTimeResponse = {
    bucketSize: BucketSize;
    timeZone: string;
    buckets: ProfitBucketDto[];
    currency?: UserCurrency;
};
