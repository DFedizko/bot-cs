import z from "zod";
import { AgentRarity } from "@/contexts/shared-kernel/domain/agent-rarity";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import { CS2StickerRarity } from "@/contexts/shared-kernel/domain/sticker-rarity";

export const itemRaritySchema = z.union([z.enum(Rarity), z.enum(CS2StickerRarity), z.enum(AgentRarity)]);
