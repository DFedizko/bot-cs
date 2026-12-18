const LOCALE = "en-US";
const FRACTION_DIGITS = 2;
const PLUS = "+";
const PERCENT_FORMAT = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: FRACTION_DIGITS,
    maximumFractionDigits: FRACTION_DIGITS,
});

export const formatSignedPercent = (percent: number): string =>
    `${percent > 0 ? PLUS : ""}${PERCENT_FORMAT.format(percent)}%`;
