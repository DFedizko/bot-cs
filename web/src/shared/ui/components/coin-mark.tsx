import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import coin from "@/shared/ui/assets/csgoempire-coin.png";

type CoinMarkProps = Omit<ComponentProps<"img">, "src" | "alt">;

export function CoinMark({ className, ...props }: CoinMarkProps) {
    return <img src={coin} alt="" aria-hidden className={cn("size-3 shrink-0", className)} {...props} />;
}
