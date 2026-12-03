export const dropSettled = (names: ReadonlyArray<string>, settled: ReadonlyArray<string>): Array<string> =>
    names.filter((name) => !settled.includes(name));
