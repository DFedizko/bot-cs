import type { ByMykelAgent } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-agent";
import type { GetAgents } from "@/contexts/catalog/infrastructure/http/bymykel/get-agents";

export const bloodyDarryl = {
    id: "agent-4613",
    name: "Bloody Darryl The Strapped | The Professionals",
    description:
        "Before he was leader of the heist gang 'The Professionals' Sir Bloody Darryl was more simply called, Bloody Darryl. Still your friendly neighborhood psychopath…",
    def_index: "4613",
    rarity: { id: "rarity_legendary_character", name: "Superior", color: "#d32ce6" },
    collections: [
        {
            id: "collection-set-op11-characters",
            name: "Operation Riptide Agents",
            image: "https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/main/static/panorama/images/econ/set_icons/set_op11_characters_png.png",
        },
    ],
    team: { id: "terrorists", name: "Terrorist" },
    market_hash_name: "Bloody Darryl The Strapped | The Professionals",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIa-2lmxU-LR0dnuNm6E8Vl45Iv181z1fgn8oYby8iRe_OGnZ6psLM-FD3WWlKAhtLhqHXDilxgm4z7dztesJH2SbgApCMchFrQNsRSxw4XhYeK0swbYlcsbmucxTysR",
    model_player: "agents/models/tm_professional/tm_professional_varf5.vmdl",
    original: {
        name: "customplayer_tm_professional_varf5",
        image_inventory: "econ/characters/customplayer_tm_professional_varf5",
    },
} satisfies ByMykelAgent;

export const cmdrMaeJamison = {
    id: "agent-4711",
    name: "Cmdr. Mae 'Dead Cold' Jamison | SWAT",
    description:
        "Cmdr. 'Dead Cold' Jamison has just about seen it all. Skeptical and wry in the midst of deadly combat, others could mistake her for being nonchalant about the…",
    def_index: "4711",
    rarity: { id: "rarity_ancient_character", name: "Master", color: "#eb4b4b" },
    collections: [
        {
            id: "collection-set-op10-characters",
            name: "Broken Fang Agents",
            image: "https://raw.githubusercontent.com/ByMykel/counter-strike-image-tracker/main/static/panorama/images/econ/set_icons/set_op10_characters_png.png",
        },
    ],
    team: { id: "counter-terrorists", name: "Counter-Terrorist" },
    market_hash_name: "Cmdr. Mae 'Dead Cold' Jamison | SWAT",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIa-2lmxU-LR0dnuNm6E8Vl45Iv181z1fh7lk6nz6iNP0OSveq1sLuSWQDGVlbx34-Q8HC3nk012tWzTzY79JHiQOgYpW8B3EeYN40HtxtzlNuz8p1uJLMIs6sE",
    model_player: "agents/models/ctm_swat/ctm_swat_variante.vmdl",
    original: {
        name: "customplayer_ctm_swat_variante",
        image_inventory: "econ/characters/customplayer_ctm_swat_variante",
    },
} satisfies ByMykelAgent;

export const agents = (): GetAgents.Response => [bloodyDarryl, cmdrMaeJamison].map((entry) => structuredClone(entry));
