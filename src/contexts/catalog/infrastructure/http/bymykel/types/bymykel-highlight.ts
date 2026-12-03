import type { ByMykelOriginalImage } from "./bymykel-item-refs";

export type ByMykelHighlightStage = "Quarterfinal" | "Semifinal" | "Grand Final" | "Stage I" | "Stage II" | "Stage III";

export interface ByMykelHighlight {
    id: string;
    def_index: string;
    name: string;
    description: string;
    tournament_event: string;
    team0: string;
    team1: string;
    stage: ByMykelHighlightStage;
    tournament_player: string | null;
    type: "player" | "team";
    map: string;
    market_hash_name: string;
    image: string;
    video: string;
    thumbnail: string;
    original: ByMykelOriginalImage & { id: string };
}
