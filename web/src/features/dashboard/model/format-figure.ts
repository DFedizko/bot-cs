import type { FigurePart } from "./figure-part";

const LOCALE = "en-US";
const PART_SEPARATOR = " ";
const UNKNOWN = "—";

export const formatFigure = (parts: ReadonlyArray<FigurePart>): string =>
    parts.length === 0
        ? UNKNOWN
        : parts
              .map(
                  ({ value, format, prefix, suffix }) =>
                      `${prefix}${new Intl.NumberFormat(LOCALE, format).format(value)}${suffix}`,
              )
              .join(PART_SEPARATOR);
