import { CoinImage } from "../marks/coin-image";

export function MoneyHeldDrawing() {
    return (
        <>
            <path className="action-lock-close" d="M47 38V27a13 13 0 0 1 26 0v11" />
            <rect className="fill-surface" x="37" y="38" width="46" height="36" rx="5" />
            <g className="action-coin-drop">
                <CoinImage x="46" y="42" size={28} />
            </g>
            <path d="M33 87h3M42 87h3" />
            <path className="stroke-line-strong" d="M51 87h3M60 87h3M69 87h3M78 87h3M87 87h3" />
        </>
    );
}
