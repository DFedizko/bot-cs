import type { MaxMode } from "./max-mode";
import type { Wear } from "@/shared/model/wear/wear";

export type WantedItemDraft = {
    maxMode: MaxMode;
    percentage: string;
    value: string;
    wear: Wear | null;
    enabled: boolean;
};
