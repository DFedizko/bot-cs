import { RifleMark } from "../marks/rifle-mark";

export function DeliveryFailedDrawing() {
    return (
        <>
            <path className="stroke-muted" d="M26 58v20a4 4 0 0 0 4 4h60a4 4 0 0 0 4-4V58" />
            <path className="stroke-danger" d="M20 56h80" />
            <g className="action-skin-bounce">
                <RifleMark x="29" y="21" width="50" height="18" />
            </g>
            <path className="action-failed-cross stroke-danger" d="M88 16l14 14M102 16l-14 14" />
        </>
    );
}
