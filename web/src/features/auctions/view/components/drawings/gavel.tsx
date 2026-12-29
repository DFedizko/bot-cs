import type { ComponentProps } from "react";

export function Gavel(props: Omit<ComponentProps<"g">, "children">) {
    return (
        <g {...props}>
            <circle cx="24" cy="62" r="6" />
            <path d="M30 62h38" />
            <rect x="68" y="48" width="15" height="28" rx="3" />
        </g>
    );
}
