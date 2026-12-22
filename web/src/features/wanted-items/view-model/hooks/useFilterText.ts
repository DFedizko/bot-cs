import { useEffect, useEffectEvent, useState } from "react";

type FilterTextOptions = {
    accountId: string;
    applied: string;
    onApply: (text: string) => void;
};

type TypedText = { accountId: string; applied: string; text: string; sent: string | null };

const FILTER_DELAY_MS = 250;

export function useFilterText({ accountId, applied, onApply }: FilterTextOptions) {
    const [typed, setTyped] = useState<TypedText>({ accountId, applied, text: applied, sent: null });
    const wanted = typed.text.trim();
    const apply = (text: string) => {
        setTyped((current) => ({ ...current, sent: text }));
        onApply(text);
    };
    const applyWanted = useEffectEvent(() => apply(wanted));

    if (typed.accountId !== accountId || typed.applied !== applied) {
        const isOwnChange = typed.accountId === accountId && applied === typed.sent;
        setTyped({ accountId, applied, text: isOwnChange ? typed.text : applied, sent: null });
    }

    useEffect(() => {
        if (wanted === applied) return;
        const timer = setTimeout(() => applyWanted(), FILTER_DELAY_MS);
        return () => clearTimeout(timer);
    }, [wanted, applied, accountId]);

    const changeFilterText = (text: string) => setTyped((current) => ({ ...current, text }));

    const clearFilterText = () => {
        changeFilterText("");
        if (applied !== "") apply("");
    };

    return { filterText: typed.text, changeFilterText, clearFilterText };
}
