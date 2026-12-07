import type { ByMykelHighlight } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-highlight";
import type { GetHighlights } from "@/contexts/catalog/infrastructure/http/bymykel/get-highlights";

export const highlightChopperDoubleKill = {
    id: "highlight-1",
    def_index: "1",
    name: "Souvenir Charm | Austin 2025 Highlight | chopper Double Kill",
    description: "chopper gets a double kill on the A-site defense from Balcony on Mirage.",
    tournament_event: "Austin 2025",
    team0: "Team Spirit",
    team1: "MOUZ",
    stage: "Quarterfinal",
    tournament_player: "chopper",
    type: "player",
    map: "de_mirage",
    market_hash_name: "Souvenir Charm | Austin 2025 Highlight | chopper Double Kill",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGI6zwki4Uf_a0IWgIGjFtQQgu4z31VjyUk-hzMOu-3APtqX8a_U6c6SRW2TGlL4k5uI-TXzhxEUm6mqDzN2pcC6WZwR0A4wwG7BUDwUFHQ",
    video: "https://cdn.steamstatic.com/apps/csgo/videos/highlightreels/024/081v106_005/024_081v106_005_de_mirage_aus2025_chopper2kvsmouzonmirage1_ww_1080p.webm",
    thumbnail:
        "https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/refs/heads/main/static/highlightreels/ww/1.webp",
    original: { id: "aus2025_chopper2kvsmouzonmirage1", image_inventory: "econ/keychains/aus2025/kc_aus2025" },
} satisfies ByMykelHighlight;

export const highlights = (): GetHighlights.Response =>
    [highlightChopperDoubleKill].map((entry) => structuredClone(entry));
