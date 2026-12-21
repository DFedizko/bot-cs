const LOCALE = "en-US";

const COMPACT = new Intl.NumberFormat(LOCALE, { notation: "compact", maximumFractionDigits: 1 });

export const formatAxisValue = (value: number) => COMPACT.format(value);
