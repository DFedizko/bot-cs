import { RifleMark } from "../marks/rifle-mark";

export function BuyerFoundDrawing() {
    return (
        <>
            <rect x="8" y="36" width="44" height="31" rx="3" />
            <RifleMark x="13" y="45.4" width="34" height="12.3" />
            <path className="action-buyer-link stroke-accent" d="M58 51h12" />
            <g className="action-buyer-arrive">
                <circle cx="92" cy="34" r="10" />
                <path d="M76 68v-3a14 14 0 0 1 14-13h4a14 14 0 0 1 14 13v3" />
            </g>
        </>
    );
}
