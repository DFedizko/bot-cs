import karambit from "@/shared/ui/assets/karambit.svg";

const CONTOUR =
    "M31 64C17 65 15 45 29 41C42 38 48 25 66 22C90 18 104 34 103 51C102 65 93 76 86 75C78 74 78 63 68 61C54 58 44 63 31 64Z";

export function WonDrawing() {
    return (
        <>
            <path className="action-contour-near stroke-accent" d={CONTOUR} />
            <g transform="translate(-10.8 -8.64) scale(1.18)">
                <path className="action-contour-middle stroke-accent opacity-55" strokeWidth="2.12" d={CONTOUR} />
            </g>
            <g transform="translate(-21.6 -17.28) scale(1.36)">
                <path className="action-contour-far stroke-accent opacity-26" strokeWidth="1.84" d={CONTOUR} />
            </g>
            <g className="action-knife-window">
                <svg x="29" y="33" width="62" height="33">
                    <g className="action-knife-reveal">
                        <image className="action-knife" href={karambit} width="62" height="33" />
                    </g>
                </svg>
            </g>
        </>
    );
}
