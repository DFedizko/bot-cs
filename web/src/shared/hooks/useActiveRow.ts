import { useState } from "react";

const FIRST_ROW = 0;

export function useActiveRow(resetKey: unknown) {
    const [active, setActive] = useState({ resetKey, index: FIRST_ROW });
    if (active.resetKey !== resetKey) setActive({ resetKey, index: FIRST_ROW });
    const activeIndex = active.resetKey === resetKey ? active.index : FIRST_ROW;
    const activateRow = (index: number) => setActive({ resetKey, index });
    return { activeIndex, activateRow };
}
