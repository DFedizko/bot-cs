const STEP = 1;
const FIRST_ROW = 0;
const NO_ROWS = 0;

type RowMove = (active: number, last: number) => number;

const ROW_MOVES: Readonly<Partial<Record<string, RowMove>>> = {
    ArrowDown: (active, last) => Math.min(active + STEP, last),
    ArrowUp: (active) => Math.max(active - STEP, FIRST_ROW),
    Home: () => FIRST_ROW,
    End: (_active, last) => last,
};

export function toNextActiveRow(key: string, active: number, total: number): number | undefined {
    const move = ROW_MOVES[key];
    if (!move || total === NO_ROWS) return undefined;
    return move(active, total - STEP);
}
