import type { paths } from "@/shared/api/bot-api";
import { WEARS } from "@/shared/model/wear/wears";
import { DOPPLER_PHASES } from "@/shared/model/doppler-phase/doppler-phases";
import type { MockCatalogItem } from "./mock-catalog-item";

type MockCatalogWears = paths["/catalog/items/wears"]["get"]["responses"][200]["content"]["application/json"];

const isVersionOf = (item: MockCatalogItem) => (other: MockCatalogItem) =>
    other.wear !== null &&
    other.weapon === item.weapon &&
    other.skin === item.skin &&
    other.stattrak === item.stattrak &&
    other.souvenir === item.souvenir;

const wearRankOf = ({ wear }: MockCatalogItem) => WEARS.findIndex((known) => known === wear);

const phaseRankOf = ({ phase }: MockCatalogItem) => DOPPLER_PHASES.findIndex((known) => known === phase);

const byPhaseThenWear = (left: MockCatalogItem, right: MockCatalogItem) =>
    phaseRankOf(left) - phaseRankOf(right) || wearRankOf(left) - wearRankOf(right);

export function listMockCatalogWears(
    catalog: ReadonlyArray<MockCatalogItem>,
    marketHashName: string,
): MockCatalogWears {
    const item = catalog.find((known) => known.marketHashName === marketHashName);
    const versions = item?.wear ? catalog.filter(isVersionOf(item)).sort(byPhaseThenWear) : [];
    return {
        items: versions.filter(({ phase }) => phase === item?.phase),
        phases: versions.filter(({ phase }) => phase !== null),
    };
}
