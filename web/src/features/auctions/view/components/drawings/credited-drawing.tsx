import { CoinImage } from "../marks/coin-image";

export function CreditedDrawing() {
    return (
        <>
            <g className="action-coin-first">
                <CoinImage x="8" y="50" size={34} />
            </g>
            <g className="action-coin-second">
                <CoinImage x="40" y="50" size={34} />
            </g>
            <g className="action-coin-third">
                <CoinImage x="24" y="21" size={34} />
            </g>
            <path className="action-profit-rise stroke-positive" d="M98 80V28M86 40l12-12 12 12" />
        </>
    );
}
