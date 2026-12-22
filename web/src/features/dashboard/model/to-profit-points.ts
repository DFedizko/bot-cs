import { COIN_CURRENCY } from "@/shared/model/currency/coin-currency";
import { formatSignedMoney } from "@/shared/model/currency/format-signed-money";
import { toValueTone } from "@/shared/model/tone/to-value-tone";
import { BUCKET_FORMATS } from "./bucket-formats";
import type { ProfitPoint } from "./profit-point";
import type { ProfitTimeline } from "./profit-timeline";
import { readBucketStart } from "./read-bucket-start";
import { toMajorUnits } from "./to-major-units";

export function toProfitPoints({ bucketSize, buckets, currency }: ProfitTimeline): Array<ProfitPoint> {
    const formats = BUCKET_FORMATS[bucketSize];
    return buckets.map(({ bucket, profitCents }) => {
        const start = readBucketStart(bucket);
        return {
            bucket,
            tick: formats.tick(start),
            title: formats.title(start),
            value: toMajorUnits(profitCents, currency),
            text: formatSignedMoney(profitCents, currency).text,
            coin: currency === COIN_CURRENCY,
            tone: toValueTone(profitCents),
        };
    });
}
