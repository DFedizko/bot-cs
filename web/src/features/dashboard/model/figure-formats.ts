import type { FigureFormat } from "./figure-format";

const FRACTION_DIGITS = 2;

export const PERCENT_FORMAT: FigureFormat = {
    style: "percent",
    minimumFractionDigits: FRACTION_DIGITS,
    maximumFractionDigits: FRACTION_DIGITS,
    signDisplay: "exceptZero",
};

export const MONEY_FORMAT: FigureFormat = {
    minimumFractionDigits: FRACTION_DIGITS,
    maximumFractionDigits: FRACTION_DIGITS,
};

export const COUNT_FORMAT: FigureFormat = { maximumFractionDigits: 0 };
