import z from "zod";
import type { Clock } from "@/packages/application/clock";
import type { TradesPeriod } from "../../application/trades-period";
import { FORECAST_MONTHS, type ForecastMonths } from "../../application/forecast-capital/forecast-capital.query";
import { DASHBOARD_PERIOD_EXAMPLE } from "../../infrastructure/docs/dashboard.example";
import { showInCurrencyField } from "./trade-record.fields";

const PLAIN_DIGITS = /^\d+$/;
const ACCOUNT_DESCRIPTION = "The CSGOEmpire user id of the account, in plain digits";
const FROM_DESCRIPTION =
    "The start of the period, as an ISO 8601 instant with its offset; a trade counts by its credit date";
const TO_DESCRIPTION = "The end of the period, included, as an ISO 8601 instant; never in the future";
const TIME_ZONE_DESCRIPTION = "The IANA time zone that groups the trades by local hour, day, month and year";
const MONTHS_DESCRIPTION = `How many months to forecast: ${FORECAST_MONTHS.join(", ")} (12 when left out)`;
const UNKNOWN_TIME_ZONE = "Invalid time zone: expected an IANA name, such as America/Sao_Paulo";
const FROM_AFTER_TO = "The period starts after it ends: from must not be after to";
const TO_IN_FUTURE = "The period can't end in the future";
const FROM_PATH = "from";
const TO_PATH = "to";

const isTimeZone = (timeZone: string): boolean => {
    try {
        new Intl.DateTimeFormat(undefined, { timeZone });
        return true;
    } catch {
        return false;
    }
};

const instantField = (description: string, example: string) =>
    z.iso
        .datetime({ offset: true })
        .meta({ description, examples: [example] })
        .transform(Date.parse)
        .meta({ description });

export const accountIdField = z
    .string()
    .regex(PLAIN_DIGITS)
    .meta({ description: ACCOUNT_DESCRIPTION, examples: [DASHBOARD_PERIOD_EXAMPLE.accountId] })
    .transform(Number)
    .pipe(z.number().int().positive())
    .meta({ description: ACCOUNT_DESCRIPTION });

export const periodShape = {
    accountId: accountIdField,
    from: instantField(FROM_DESCRIPTION, DASHBOARD_PERIOD_EXAMPLE.from),
    to: instantField(TO_DESCRIPTION, DASHBOARD_PERIOD_EXAMPLE.to),
    timeZone: z
        .string()
        .refine(isTimeZone, UNKNOWN_TIME_ZONE)
        .meta({ description: TIME_ZONE_DESCRIPTION, examples: [DASHBOARD_PERIOD_EXAMPLE.timeZone] }),
    currency: showInCurrencyField,
};

const FORECAST_MONTH_NAMES = FORECAST_MONTHS.map(String) as [string, ...string[]];

export const forecastMonthsField = z
    .enum(FORECAST_MONTH_NAMES)
    .meta({ description: MONTHS_DESCRIPTION, examples: [DASHBOARD_PERIOD_EXAMPLE.months] })
    .transform((months) => Number(months) as ForecastMonths)
    .optional()
    .meta({ description: MONTHS_DESCRIPTION });

export const checkPeriod =
    (clock: Clock) =>
    ({ from, to }: Pick<TradesPeriod, "from" | "to">, context: z.RefinementCtx): void => {
        if (from > to) context.addIssue({ code: "custom", path: [FROM_PATH], message: FROM_AFTER_TO });
        if (to > clock.now()) context.addIssue({ code: "custom", path: [TO_PATH], message: TO_IN_FUTURE });
    };
