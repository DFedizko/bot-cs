import { Gavel } from "./gavel";

export function BidPlacedDrawing() {
    return (
        <>
            <path className="stroke-line-strong" d="M58 80h36M108 20v60M103 60h10" />
            <Gavel className="action-gavel-strike stroke-accent" />
            <path className="action-bid-impact stroke-accent" d="M56 86l-5 5M76 87v6M96 86l5 5" />
            <path className="action-bid-tick stroke-accent" d="M101 42h14" />
        </>
    );
}
