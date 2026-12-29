import type { MockCatalogItem } from "./mock-catalog-item";

type OtherItem = Pick<MockCatalogItem, "type" | "name" | "rarity" | "imageUrl">;

const STEAM_IMAGES = "https://community.akamai.steamstatic.com/economy/image/";
const WITHOUT_SKIN_DETAILS = { weapon: null, skin: null, wear: null, stattrak: null, souvenir: null, phase: null };

const OTHER_ITEMS: ReadonlyArray<OtherItem> = [
    {
        type: "Sticker",
        name: "Sticker | Crown (Foil)",
        rarity: "Exotic",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjNm1PHic4ERmpsj3-FbwTyL3kZ_ssycDt6v4PvU_dvTGDWGWl-xwtLZoS36ykB4ltTvXy42seS_EPFQpC8BuBbldJQkRI1c`,
    },
    {
        type: "Sticker",
        name: "Sticker | Titan (Holo) | Katowice 2014",
        rarity: "Remarkable",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjM-sJnCW8Vli_YTxuAm2FVLll4Lh8x1T4P6hJqZrJfHAXjXGkr0i4rc_GSjixEh35GSAnNr8IyqSbg8kA8ciRrQJshGm0oqwlCzKr50`,
    },
    {
        type: "Sticker",
        name: "Sticker | s1mple (Gold) | Stockholm 2021",
        rarity: "Extraordinary",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjNm1Onic7QQlpta7-VDgfg6gk4bs-B1c4P6qJv1seKHGWmPHwrYu4LcwH3nnlhx_t2jSnIr7dSmQa1JyX5RxR7QI5kOm0oqwa5pQJSY`,
    },
    {
        type: "Sticker Slab",
        name: "Sticker Slab | Crown (Foil)",
        rarity: "Exotic",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjNm1PHic4ERmpsj3-FbwTyL3kZ_swnMIuqeRO_MjcKCQX2TCxetz6bM5G3m3k0h-622Ez4ypJ3yVawcgW5EjRLEO5xC_lcqnab0G-GS_CA`,
    },
    {
        type: "Graffiti",
        name: "Sealed Graffiti | Blood Boiler",
        rarity: "Exotic",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai0ki7VeTHjMmuOHaC619h7bj540G3EFLzkpnv-R1Z4PuibbYjIqbBDGPGl7p147k-Sn_lxR5z5mXVmdn4J3yXO1MmX5AhE7UNtkW9m8qnab0X0Kv8Bg`,
    },
    {
        type: "Souvenir Charm",
        name: "Souvenir Charm | Austin 2025 Highlight | chopper Double Kill",
        rarity: null,
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGI6zwki4Uf_a0IWgIGjFtQQgu4z31VjyUk-hzMOu-3APtqX8a_U6c6SRW2TGlL4k5uI-TXzhxEUm6mqDzN2pcC6WZwR0A4wwG7BUDwUFHQ`,
    },
    {
        type: "Case",
        name: "Kilowatt Case",
        rarity: "Base Grade",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bj35VTqVBP4io_frnEVvqf_a6VoIfGSXz7Hlbwg57QwSS_mxhl15jiGyN37c3_GZw91W8BwRflK7EfKsa2sfw`,
    },
    {
        type: "Case",
        name: "Fracture Case",
        rarity: "Base Grade",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bj35VTqVBP4io_fr3QV7aD7OP01IfbGDzPCmbsm4LU5GnvkzUsi4WvUmIqtci_CPQNyApsjE_lK7EfrhW545A`,
    },
    {
        type: "Case",
        name: "Copenhagen 2024 Inferno Souvenir Package",
        rarity: "Base Grade",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJKz2lu_XsnXwtmkJjSU91dh8bj3-lG1EU-loYby8i9U0ParV61jJvWBAGjekL9wsudvHHnhzUkm4W2Az96vcX6UZ1N1X5RwROIKsELuwIDuN7y04xue1dxm9sz2hg`,
    },
    {
        type: "Music Kit",
        name: "Music Kit | Daniel Sadowski, Crimson Assault",
        rarity: "High Grade",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIijyEKzb_3d19nuMXqZ7FN554bw5U70ShTOzseu_HBZ6aurOvI5cPWSXGOSw-gjtLE4GHCxwktx6jjVw4msJHzGaQIgAowwG7B47VZqDQ`,
    },
    {
        type: "Music Kit",
        name: "StatTrak™ Music Kit | Daniel Sadowski, Crimson Assault",
        rarity: "High Grade",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIijyEKzb_3d19nuMXqZ7FN554bw5U70ShTOzseu_HBZ6aurOvI5cPWSXGOSw-gjtLE4GHCxwktx6jjVw4msJHzGaQIgAowwG7B47VZqDQ`,
    },
    {
        type: "Patch",
        name: "Patch | Crazy Banana",
        rarity: "Remarkable",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJW3z0i4VeWbwMuyMCvGqkZ04IT81VvmTxz_n9ixpXoPuKX3bPY-JKGXWzaVwL8v4OdrS3vnl0QhsWiEzdz4d3zGOw9yFNIuEqy62DQg`,
    },
    {
        type: "Collectible",
        name: "Operation Payback Pass",
        rarity: "Base Grade",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJai2l-lQ8ndwMWvJjSU6lt44Yn9_kDYUgjhjpny6R1L7uG9JqVoIqXBCDPJlrcm5rlrGnixx09352iBm9v9eHuTP1AhD8ciRrQKthem0oqwRNsC8zE`,
    },
    {
        type: "Charm",
        name: "Charm | Lil' Ava",
        rarity: "High Grade",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGI6zwki4Uf_a0IWsPGiE7Fhy-I764RbsQiL8l4Xz9Cxc4_ugY5tsNvHdCDeVxbZ0trcwF37gxUUktmyEy46ueHjDPQ4lDpZ3TeQCt0S6xNazZPSiuVIioIaFSg`,
    },
    {
        type: "Agent",
        name: "Bloody Darryl The Strapped | The Professionals",
        rarity: "Superior",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIa-2lmxU-LR0dnuNm6E8Vl45Iv181z1fgn8oYby8iRe_OGnZ6psLM-FD3WWlKAhtLhqHXDilxgm4z7dztesJH2SbgApCMchFrQNsRSxw4XhYeK0swbYlcsbmucxTysR`,
    },
    {
        type: "Agent",
        name: "Cmdr. Mae 'Dead Cold' Jamison | SWAT",
        rarity: "Master",
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIa-2lmxU-LR0dnuNm6E8Vl45Iv181z1fh7lk6nz6iNP0OSveq1sLuSWQDGVlbx34-Q8HC3nk012tWzTzY79JHiQOgYpW8B3EeYN40HtxtzlNuz8p1uJLMIs6sE`,
    },
    {
        type: "Key",
        name: "CS:GO Case Key",
        rarity: null,
        imageUrl: `${STEAM_IMAGES}i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJG51EejH-HRwtquO0SU5EVwy4zx8xe1EU_3yZfj_HEM7POoOfI0IvOQXzWRkesg5rc_HyzqlkR_5GrRw92obzvJOU2RiCYH`,
    },
];

const toCatalogItem = (item: OtherItem): MockCatalogItem => ({
    ...item,
    marketHashName: item.name,
    ...WITHOUT_SKIN_DETAILS,
});

export const MOCK_OTHER_ITEMS: ReadonlyArray<MockCatalogItem> = OTHER_ITEMS.map(toCatalogItem);
