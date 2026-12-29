import { Gavel } from "./gavel";

export function OutbidDrawing() {
    return (
        <>
            <path className="stroke-line-strong" d="M58 80h36M108 20v60M103 42h10" />
            <Gavel className="action-gavel-knock stroke-warning" />
            <path className="action-knock-arrow stroke-warning" d="M82 58A58 58 0 0 0 60 17M69 18l-9-1 0 10" />
            <path className="action-outbid-tick stroke-warning" d="M101 26h14" />
        </>
    );
}
