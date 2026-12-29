import type { ComponentProps } from "react";
import coin from "@/shared/ui/assets/csgoempire-coin.png";

type CoinImageProps = Omit<ComponentProps<"image">, "href" | "width" | "height"> & { size: number };

export function CoinImage({ size, ...props }: CoinImageProps) {
    return <image href={coin} width={size} height={size} {...props} />;
}
