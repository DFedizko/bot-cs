import z from "zod";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import { WearName } from "@/contexts/shared-kernel/domain/wear-name";
import { ItemType } from "@/contexts/shared-kernel/domain/item-type";
import { itemRaritySchema } from "@/contexts/shared-kernel/external/validation/item-rarity.schema";
import {
    CASE_ITEM_EXAMPLE,
    CATALOG_ITEM_EXAMPLE,
    DOPPLER_ITEM_EXAMPLE,
    STICKER_ITEM_EXAMPLE,
    VANILLA_ITEM_EXAMPLE,
} from "../../infrastructure/docs/catalog-item.example";

const { type, marketHashName, name, rarity, imageUrl, weapon, skin, wear } = CATALOG_ITEM_EXAMPLE;
const ONLY_FOR_SKINS = "only for skins, null for other items";

export const catalogItemSchema = z
    .object({
        type: z.enum(ItemType).meta({
            description: "The kind of item: a skin (weapons, knives and gloves), a sticker, a case, an agent…",
            examples: [type, STICKER_ITEM_EXAMPLE.type],
        }),
        marketHashName: z
            .string()
            .meta({ description: "The market name, as wanted items name the item", examples: [marketHashName] }),
        name: z.string().meta({ description: "The name CS2 displays for the item", examples: [name] }),
        rarity: itemRaritySchema.nullable().meta({
            description:
                "The rarity, as CS2 names it for the item's type (Covert for a skin, Exotic for a sticker, Master for an agent), or null for an item without rarity, such as a key",
            examples: [rarity, STICKER_ITEM_EXAMPLE.rarity],
        }),
        imageUrl: z
            .string()
            .meta({ description: "The picture of the item, loaded straight from its CDN", examples: [imageUrl] }),
        weapon: z
            .string()
            .nullable()
            .meta({ description: `The weapon, knife or gloves; ${ONLY_FOR_SKINS}`, examples: [weapon] }),
        skin: z
            .string()
            .nullable()
            .meta({
                description: `The skin's name, or null for a vanilla knife; ${ONLY_FOR_SKINS}`,
                examples: [skin],
            }),
        wear: z
            .enum(WearName)
            .nullable()
            .meta({ description: "The wear, or null for an item without wear", examples: [wear] }),
        stattrak: z
            .boolean()
            .nullable()
            .meta({ description: `Whether it is the StatTrak™ version; ${ONLY_FOR_SKINS}`, examples: [false] }),
        souvenir: z
            .boolean()
            .nullable()
            .meta({ description: `Whether it is the Souvenir version; ${ONLY_FOR_SKINS}`, examples: [false] }),
        phase: z
            .enum(DopplerPhase)
            .nullable()
            .meta({
                description: "The phase or gem of a Doppler or Gamma Doppler, or null for an item without phases",
                examples: [DOPPLER_ITEM_EXAMPLE.phase],
            }),
    })
    .meta({
        examples: [
            CATALOG_ITEM_EXAMPLE,
            VANILLA_ITEM_EXAMPLE,
            DOPPLER_ITEM_EXAMPLE,
            STICKER_ITEM_EXAMPLE,
            CASE_ITEM_EXAMPLE,
        ],
    });
