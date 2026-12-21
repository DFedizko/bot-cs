export const isFlatLine = (values: ReadonlyArray<number>) => values.every((value) => value === values[0]);
