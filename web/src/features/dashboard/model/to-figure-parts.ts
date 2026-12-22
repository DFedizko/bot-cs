import type { Currency } from "@/shared/model/currency/currency";
import { CURRENCY_SYMBOLS } from "@/shared/model/currency/currency-symbols";
import type { FigureFormat } from "./figure-format";
import type { FigurePart } from "./figure-part";
import { COUNT_FORMAT, MONEY_FORMAT, PERCENT_FORMAT } from "./figure-formats";
import { toMajorUnits } from "./to-major-units";

const HOUR_MS = 3_600_000;
const HOURS_PER_DAY = 24;
const BASIS_POINTS = 10_000;
const PARTS_PER_MILLION = 1_000_000;
const PLUS = "+";
const MINUS = "-";
const DAY_UNIT = "d";
const HOUR_UNIT = "h";

const partOf = (value: number, format: FigureFormat, prefix = "", suffix = ""): FigurePart => ({
    value,
    format,
    prefix,
    suffix,
});

const signOf = (amount: number) => {
    if (amount > 0) return PLUS;
    return amount < 0 ? MINUS : "";
};

export const TO_FIGURE_PARTS = {
    basisPoints: (bps: number | null) => (bps === null ? [] : [partOf(bps / BASIS_POINTS, PERCENT_FORMAT)]),
    partsPerMillion: (ppm: number | null) => (ppm === null ? [] : [partOf(ppm / PARTS_PER_MILLION, PERCENT_FORMAT)]),
    money: (minorUnits: number, currency: Currency) => [
        partOf(toMajorUnits(minorUnits, currency), MONEY_FORMAT, CURRENCY_SYMBOLS[currency] ?? ""),
    ],
    signedMoney: (minorUnits: number, currency: Currency) => [
        partOf(
            toMajorUnits(Math.abs(minorUnits), currency),
            MONEY_FORMAT,
            `${signOf(minorUnits)}${CURRENCY_SYMBOLS[currency] ?? ""}`,
        ),
    ],
    cycleTime: (cycleTimeMs: number | null) => {
        if (cycleTimeMs === null) return [];
        const hours = Math.floor(cycleTimeMs / HOUR_MS);
        return [
            partOf(Math.floor(hours / HOURS_PER_DAY), COUNT_FORMAT, "", DAY_UNIT),
            partOf(hours % HOURS_PER_DAY, COUNT_FORMAT, "", HOUR_UNIT),
        ];
    },
    count: (count: number) => [partOf(count, COUNT_FORMAT)],
};
