import { useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import skinsAnimation from "../assets/skins-animation.webm";
import skinsStill from "../assets/skins-still.webp";

type LightPosition = CSSProperties & { "--pointer-x": string; "--pointer-y": string };

const SHOWN_AND_MOVING = "(min-width: 961px) and (prefers-reduced-motion: no-preference)";
const SIZE = 1200;

const toPercentage = (part: number, whole: number) => `${(part / whole) * 100}%`;

export function SkinsPanel() {
    const [light, setLight] = useState<LightPosition>();

    const followPointer = ({ currentTarget, clientX, clientY }: PointerEvent) => {
        const { left, top, width, height } = currentTarget.getBoundingClientRect();
        setLight({
            "--pointer-x": toPercentage(clientX - left, width),
            "--pointer-y": toPercentage(clientY - top, height),
        });
    };

    return (
        <div
            aria-hidden
            onPointerMove={followPointer}
            onPointerLeave={() => setLight(undefined)}
            className="relative my-2 mr-2 hidden w-1/2 shrink-0 overflow-hidden rounded-lg border bg-surface split:block"
        >
            <div className="absolute inset-0 isolate skins-backdrop">
                <img
                    src={skinsStill}
                    alt=""
                    loading="lazy"
                    width={SIZE}
                    height={SIZE}
                    className="absolute top-1/2 left-1/2 size-300 max-w-none -translate-1/2"
                />
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    width={SIZE}
                    height={SIZE}
                    className="absolute top-1/2 left-1/2 size-300 max-w-none -translate-1/2"
                >
                    <source src={skinsAnimation} type="video/webm" media={SHOWN_AND_MOVING} />
                </video>
                <div
                    data-following={light && ""}
                    style={light}
                    className="absolute inset-0 moving-light mix-blend-overlay"
                />
            </div>
        </div>
    );
}
