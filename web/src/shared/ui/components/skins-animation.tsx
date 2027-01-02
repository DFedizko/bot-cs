import { useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { cn } from "@/shared/lib/cn";
import skinsAnimation from "@/shared/ui/assets/skins-animation.webm";
import skinsStill from "@/shared/ui/assets/skins-still.webp";

type SkinsAnimationProps = { className: string; pictureClass: string };
type LightPosition = CSSProperties & { "--pointer-x": string; "--pointer-y": string };

const SHOWN_AND_MOVING = "(min-width: 961px) and (prefers-reduced-motion: no-preference)";
const SIZE = 1200;

const toPercentage = (part: number, whole: number) => `${(part / whole) * 100}%`;

export function SkinsAnimation({ className, pictureClass }: SkinsAnimationProps) {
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
            className={cn("relative overflow-hidden", className)}
        >
            <div className="absolute inset-0 isolate skins-backdrop">
                <img
                    src={skinsStill}
                    alt=""
                    loading="lazy"
                    width={SIZE}
                    height={SIZE}
                    className={cn("absolute", pictureClass)}
                />
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    width={SIZE}
                    height={SIZE}
                    className={cn("absolute", pictureClass)}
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
