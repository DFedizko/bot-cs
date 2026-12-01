import { useState } from "react";

const FIRST_ROW = 0;

export function useCatalogActiveRow(searched: string | null) {
    const [active, setActive] = useState({ searched, index: FIRST_ROW });
    const activeIndex = active.searched === searched ? active.index : FIRST_ROW;
    const activateRow = (index: number) => setActive({ searched, index });
    return { activeIndex, activateRow };
}
