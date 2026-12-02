import { useCallback, useState } from "react";
import { FIRST_INFINITE_PAGE } from "@/shared/lib/infinite-scroll/first-infinite-page";
import type { InfiniteStart } from "@/shared/lib/infinite-scroll/infinite-start";

const NO_JUMP = 0;
const NEXT_JUMP = 1;
const FIRST_START: InfiniteStart = { page: FIRST_INFINITE_PAGE, jump: NO_JUMP };

export function useInfiniteStart(resetKey: unknown) {
    const [jumped, setJumped] = useState({ resetKey, start: FIRST_START });
    if (jumped.resetKey !== resetKey) setJumped({ resetKey, start: FIRST_START });
    const start = jumped.resetKey === resetKey ? jumped.start : FIRST_START;
    const jumpTo = useCallback(
        (page: number) => setJumped((current) => ({ resetKey, start: { page, jump: current.start.jump + NEXT_JUMP } })),
        [resetKey],
    );
    return { start, jumpTo };
}
