const NONE = 0;

export const averageMockOf = (values: ReadonlyArray<number | null>) => {
    const known = values.filter((value): value is number => value !== null);
    return known.length === NONE ? null : Math.round(known.reduce((sum, value) => sum + value, NONE) / known.length);
};
