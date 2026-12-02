import { CURRENCIES } from "./currencies";
import type { Currency } from "./currency";

export const isCurrency = (value: unknown): value is Currency => CURRENCIES.some((currency) => currency === value);
