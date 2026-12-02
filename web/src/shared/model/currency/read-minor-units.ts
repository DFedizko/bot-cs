import { MAX_AMOUNT_DIGITS } from "./max-amount-digits";

const NOT_A_DIGIT = /\D/g;
const LEADING_ZEROS = /^0+/;
const NOTHING = 0;

export const readMinorUnits = (text: string, previous: number): number => {
    const digits = text.replace(NOT_A_DIGIT, "").replace(LEADING_ZEROS, "");
    if (digits.length > MAX_AMOUNT_DIGITS) return previous;
    return digits ? Number(digits) : NOTHING;
};
