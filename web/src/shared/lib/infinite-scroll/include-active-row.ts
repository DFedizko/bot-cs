const byPosition = (first: number, second: number) => first - second;

export const includeActiveRow = (rendered: ReadonlyArray<number>, active: number): Array<number> =>
    rendered.includes(active) ? [...rendered] : [...rendered, active].sort(byPosition);
