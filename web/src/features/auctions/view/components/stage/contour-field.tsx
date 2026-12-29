import { useId } from "react";
import type { CSSProperties } from "react";
import karambit from "@/shared/ui/assets/karambit.svg";

const VIEW_BOX = "0 0 760 440";
const FILL_BOX = "xMidYMid slice";
const KNIFE =
    "M82 72C110 52 150 32 190 25C196 22 192 8 206 5C255 -5 310 15 328 65C342 110 318 150 278 173C282 130 262 85 235 72C222 66 210 82 200 76C192 70 196 62 184 62C150 64 110 82 84 98Z";
const RING = { cx: 45, cy: 98, r: 40 };
const PLACE = "translate(295.7 175) scale(.5)";
const LINE = 7;
const WAVES = [
    [712, 468, 254, 70],
    [802, 546, 322, 128],
    [896, 627, 393, 189],
];

export function ContourField() {
    const id = useId();
    const knife = `${id}knife`;
    const light = `${id}light`;
    return (
        <div aria-hidden className="absolute inset-0 grid place-items-center overflow-hidden">
            <svg className="absolute size-0">
                <defs>
                    <g id={knife} strokeLinejoin="round">
                        <path d={KNIFE} />
                        <circle {...RING} />
                    </g>
                    <radialGradient id={light} gradientUnits="userSpaceOnUse" cx="470" cy="150" r="430">
                        <stop offset="0" stopColor="var(--color-ink)" />
                        <stop offset=".3" stopColor="var(--color-accent)" />
                        <stop offset=".72" stopColor="var(--color-line-strong)" />
                        <stop offset="1" stopColor="var(--color-line)" />
                    </radialGradient>
                </defs>
            </svg>
            {WAVES.map((widths, wave) => (
                <svg
                    key={widths[0]}
                    viewBox={VIEW_BOX}
                    preserveAspectRatio={FILL_BOX}
                    style={{ "--wave": wave } as CSSProperties}
                    className="absolute inset-0 size-full contour-wave"
                >
                    <mask id={`${id}${wave}`} maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="440">
                        <g transform={PLACE}>
                            {widths.flatMap((width) => [
                                <use key={width} href={`#${knife}`} stroke="white" strokeWidth={width} />,
                                <use key={-width} href={`#${knife}`} stroke="black" strokeWidth={width - LINE} />,
                            ])}
                        </g>
                    </mask>
                    <rect width="760" height="440" fill={`url(#${light})`} mask={`url(#${id}${wave})`} />
                </svg>
            ))}
            <img src={karambit} alt="" className="relative w-44 contour-mark" />
        </div>
    );
}
