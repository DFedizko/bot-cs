const MS_PER_SECOND = 1000;
const DATE_TIME_LENGTH = 19;

export const secondsOf = (milliseconds: number): number => Math.floor(milliseconds / MS_PER_SECOND);

export const csgDate = (milliseconds = Date.now()): string =>
    new Date(milliseconds).toISOString().slice(0, DATE_TIME_LENGTH).replace("T", " ");
