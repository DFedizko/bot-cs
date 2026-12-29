import z from "zod";
import { DopplerPhase } from "@/contexts/shared-kernel/domain/doppler-phase";
import {
    CHARM_EXAMPLE as CHARM,
    PERCENTAGE_EXAMPLE,
    STICKER_EXAMPLE as STICKER,
} from "../../infrastructure/docs/item-details.example";

const UNKNOWN = "null when CSGOEmpire didn't send it";

const numberOrUnknown = (description: string, example: number | null) =>
    z
        .number()
        .nullable()
        .meta({ description: `${description}, ${UNKNOWN}`, examples: [example] });

const percentage = (kind: string) =>
    z
        .number()
        .nullable()
        .meta({
            description: `The item's ${kind} percentage, exactly as CSGOEmpire sent it at the purchase, null when unknown or when the item has none`,
            examples: [PERCENTAGE_EXAMPLE, null],
        });

const stickerSchema = z
    .object({
        name: z.string().meta({ description: "The sticker's name", examples: [STICKER.name] }),
        slot: numberOrUnknown("The sticker's slot, from 0; slots can skip", STICKER.slot),
        stickerId: numberOrUnknown("CSGOEmpire's id of the sticker", STICKER.stickerId),
        wear: numberOrUnknown("How worn the sticker is", STICKER.wear),
        offsetX: numberOrUnknown("How far the sticker was moved horizontally", STICKER.offsetX),
        offsetY: numberOrUnknown("How far the sticker was moved vertically", STICKER.offsetY),
    })
    .meta({ examples: [STICKER] });

const charmSchema = z
    .object({
        name: z.string().meta({ description: "The charm's name", examples: [CHARM.name] }),
        slot: numberOrUnknown("The charm's slot, from 0", CHARM.slot),
        charmId: numberOrUnknown("CSGOEmpire's id of the charm", CHARM.charmId),
    })
    .meta({ examples: [CHARM] });

export const itemDetailsFields = {
    fadePercentage: percentage("fade"),
    bluePercentage: percentage("blue"),
    phase: z
        .enum(DopplerPhase)
        .nullable()
        .meta({
            description:
                "The phase or gem of a Doppler or a Gamma Doppler, read from the end of its name, null for any other item or when the name has none",
            examples: [DopplerPhase.PHASE_2, null],
        }),
    stickers: z
        .array(stickerSchema)
        .nullable()
        .meta({
            description:
                "The stickers on the item when bought, null when unknown or when nothing makes the item special",
            examples: [[STICKER]],
        }),
    charms: z
        .array(charmSchema)
        .nullable()
        .meta({
            description: "The charms on the item when bought, null when unknown or when nothing makes the item special",
            examples: [[CHARM]],
        }),
};
