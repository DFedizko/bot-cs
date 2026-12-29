import type { ItemVerdict } from "@/contexts/shared-kernel/events/item-judged.event";
import type { MaxForPrimitives } from "../../domain/wanted-item/max-for/max-for";
import type { EvaluateItemCommand } from "./evaluate-item.command";

export type ItemJudgement = { verdict: ItemVerdict; maxPrice: number; maxFor: MaxForPrimitives };

export interface EvaluationNews {
    unwanted(item: EvaluateItemCommand): void;
    judged(item: EvaluateItemCommand, judgement: ItemJudgement): void;
}
