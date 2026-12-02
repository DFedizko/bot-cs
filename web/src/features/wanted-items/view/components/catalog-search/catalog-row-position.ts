import type { CSSProperties } from "react";
import type { CatalogRowSlot } from "../../../model/catalog-row";

export const catalogRowPosition = ({ start, size }: CatalogRowSlot): CSSProperties => ({
    height: size,
    transform: `translateY(${start}px)`,
});
