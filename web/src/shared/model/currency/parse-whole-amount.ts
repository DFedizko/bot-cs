const WHOLE_NUMBER = /^\d+$/;
const MAX_WHOLE_AMOUNT = 1_000_000;

export const parseWholeAmount = (text: string): number | null => {
    const trimmed = text.trim();
    const amount = Number(trimmed);
    return WHOLE_NUMBER.test(trimmed) && amount > 0 && amount <= MAX_WHOLE_AMOUNT ? amount : null;
};
