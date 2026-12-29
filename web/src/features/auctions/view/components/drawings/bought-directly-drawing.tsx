import { RifleMark } from "../marks/rifle-mark";
import { CoinImage } from "../marks/coin-image";

export function BoughtDirectlyDrawing() {
    return (
        <>
            <path className="stroke-line-strong" d="M66 34h42M12 74h58" />
            <circle className="stroke-accent" cx="38" cy="34" r="22" />
            <g className="action-skin-in">
                <RifleMark x="20" y="27.5" width="36" height="13" />
            </g>
            <g className="action-coin-out">
                <CoinImage x="75" y="59" size={30} />
            </g>
        </>
    );
}
