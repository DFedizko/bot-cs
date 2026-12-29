import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { UIEvent } from "react";
import type { LoggedEntry } from "../../../model/activity/activity-entry";

type Lines = ReadonlyArray<LoggedEntry>;

const NEAR_END_PX = 24;

const isAtEnd = ({ scrollHeight, scrollTop, clientHeight }: HTMLElement) =>
    scrollHeight - scrollTop - clientHeight <= NEAR_END_PX;

export function useLatestLines(lines: Lines, isOpen: boolean) {
    const listRef = useRef<HTMLDivElement>(null);
    const [held, setHeld] = useState<Lines | null>(null);
    const isFollowing = held === null;

    useLayoutEffect(() => {
        const list = listRef.current;
        if (isFollowing && list) list.scrollTop = list.scrollHeight;
    }, [isFollowing, isOpen, lines]);

    const noteScroll = (event: UIEvent<HTMLDivElement>) => {
        const isEnd = isAtEnd(event.currentTarget);
        setHeld((current) => (isEnd ? null : (current ?? lines)));
    };
    const showLatest = useCallback(() => setHeld(null), []);

    return { listRef, shown: held ?? lines, isFollowing, noteScroll, showLatest };
}
