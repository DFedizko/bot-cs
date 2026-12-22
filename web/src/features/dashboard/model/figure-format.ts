export type FigureFormat = Omit<Intl.NumberFormatOptions, "notation"> & { notation?: "standard" | "compact" };
