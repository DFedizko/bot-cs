import { COIN_CURRENCY } from "@/shared/model/currency/coin-currency";
import { formatMoney } from "@/shared/model/currency/format-money";
import { formatSignedMoney } from "@/shared/model/currency/format-signed-money";
import { toValueTone } from "@/shared/model/tone/to-value-tone";
import { BUCKET_FORMATS } from "./bucket-formats";
import type { CapitalForecast } from "./capital-forecast";
import type { ForecastBar } from "./forecast-bar";
import { readBucketStart } from "./read-bucket-start";
import { toMajorUnits } from "./to-major-units";

export function toForecastBars({ bars, currency }: CapitalForecast): Array<ForecastBar> {
    return bars.map(({ month, capitalCents, profitCents }) => {
        const start = readBucketStart(month);
        return {
            month,
            tick: BUCKET_FORMATS.month.tick(start),
            title: BUCKET_FORMATS.month.title(start),
            value: toMajorUnits(capitalCents, currency),
            text: formatMoney(capitalCents, currency).text,
            profitText: formatSignedMoney(profitCents, currency).text,
            coin: currency === COIN_CURRENCY,
            tone: toValueTone(profitCents),
        };
    });
}
