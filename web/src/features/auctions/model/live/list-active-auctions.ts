import type { StepName } from "../activity/skin-step";
import type { ShownSkin } from "./list-shown-skins";

const CLOSED: ReadonlyArray<StepName> = ["won", "lost", "left", "not_joined"];

export const listActiveAuctions = (auctions: ReadonlyArray<ShownSkin>): ReadonlyArray<ShownSkin> =>
    auctions.filter(({ skin }) => !CLOSED.includes(skin.step));
