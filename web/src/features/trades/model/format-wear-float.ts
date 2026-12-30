const LOCALE = "en-US";
const MAX_DECIMALS = 6;
const FLOAT_FORMAT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: MAX_DECIMALS });

export const formatWearFloat = (wearFloat: number): string => FLOAT_FORMAT.format(wearFloat);
