import { RifleMark } from "../marks/rifle-mark";

export function ListedDrawing() {
    return (
        <>
            <rect x="16" y="20" width="54" height="38" rx="4" />
            <RifleMark x="22" y="31.5" width="42" height="15.2" />
            <g className="action-tag-swing fill-surface stroke-accent">
                <path d="M70 30v16M70 46l11 10v24a3 3 0 0 1-3 3H62a3 3 0 0 1-3-3V56z" />
                <path d="M66 66h8M66 73h8" />
            </g>
        </>
    );
}
