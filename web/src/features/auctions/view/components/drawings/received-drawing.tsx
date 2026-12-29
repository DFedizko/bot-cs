import { RifleMark } from "../marks/rifle-mark";

export function ReceivedDrawing() {
    return (
        <>
            <g className="action-skin-drop">
                <RifleMark x="35" y="56" width="50" height="18" />
            </g>
            <path d="M26 50v28a4 4 0 0 0 4 4h60a4 4 0 0 0 4-4V50" />
            <path className="action-received-check stroke-accent" d="M50 24l8 8 15-16" />
        </>
    );
}
