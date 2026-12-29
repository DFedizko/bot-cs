import { Gavel } from "./gavel";

export function BidRefusedDrawing() {
    return (
        <>
            <path className="stroke-line-strong" d="M58 80h36" />
            <Gavel className="action-gavel-stop" />
            <path className="action-stop-line stroke-danger" d="M58 67h42" />
            <g className="action-stop-sign stroke-danger">
                <circle cx="104" cy="26" r="9" />
                <path d="M98 20l12 12" />
            </g>
        </>
    );
}
