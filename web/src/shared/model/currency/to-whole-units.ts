import { MINOR_UNITS_PER_UNIT } from "./minor-units-per-unit";

export const toWholeUnits = (minorUnits: number) => Math.ceil(minorUnits / MINOR_UNITS_PER_UNIT);
