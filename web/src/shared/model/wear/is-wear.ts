import type { Wear } from "./wear";
import { WEARS } from "./wears";

export const isWear = (value: string | null): value is Wear => WEARS.some((wear) => wear === value);
