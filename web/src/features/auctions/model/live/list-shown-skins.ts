import type { SkinInProgress } from "../activity/skin-in-progress";
import type { LivePage } from "./live-page";
import type { Moment } from "./moment";

export type ShownSkin = { skin: SkinInProgress; moment: Moment | null };
export type ShownSkins = { auctions: ReadonlyArray<ShownSkin>; trades: ReadonlyArray<ShownSkin> };

const isAuction = ({ skin }: ShownSkin) => skin.stage === "bidding";

const bySeen = (first: ShownSkin, second: ShownSkin) => first.skin.firstSeenAt - second.skin.firstSeenAt;

export function listShownSkins({ activity, moments }: Pick<LivePage, "activity" | "moments">): ShownSkins {
    if (!activity) return { auctions: [], trades: [] };
    const momentOf = (itemId: string) => moments.find((moment) => moment.itemId === itemId) ?? null;
    const ended = moments.flatMap((moment) => (moment.skin ? [{ skin: moment.skin, moment }] : []));
    const isEnded = ({ itemId }: SkinInProgress) => ended.some(({ skin }) => skin.itemId === itemId);
    const current = activity.skins.filter((skin) => !isEnded(skin));
    const shown = [...current.map((skin) => ({ skin, moment: momentOf(skin.itemId) })), ...ended].sort(bySeen);
    return { auctions: shown.filter(isAuction), trades: shown.filter((skin) => !isAuction(skin)) };
}
