import { Coins } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

const COIN_STROKE = 2;

export function CoinMark({ className, ...props }: ComponentProps<typeof Coins>) {
    return (
        <Coins
            aria-hidden
            className={cn("size-3 shrink-0 text-rarity-contraband", className)}
            strokeWidth={COIN_STROKE}
            {...props}
        />
    );
}
