import { Gavel } from "./gavel";

export function CounterBidDrawing() {
    return (
        <>
            <path className="stroke-line-strong" d="M58 80h36M108 12v68" />
            <path className="stroke-warning" d="M103 34h10" />
            <Gavel className="action-gavel-counter stroke-accent" />
            <path className="action-counter-swing stroke-accent" d="M63 16A60 60 0 0 1 80 38M50 22A48 48 0 0 1 66 40" />
            <path className="action-counter-impact stroke-accent" d="M56 86l-5 5M76 87v6M96 86l5 5" />
            <path className="action-counter-tick stroke-accent" d="M101 18h14" />
        </>
    );
}
