import type { BucketSize } from "./bucket-size";

export const BUCKET_SIZE_LABELS: Readonly<Record<BucketSize, string>> = {
    hour: "Hour",
    day: "Day",
    month: "Month",
    year: "Year",
};
