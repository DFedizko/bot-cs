import type { GetSkinsNotGrouped } from "./get-skins-not-grouped";

export interface ByMykelCatalogHttp {
    getSkinsNotGrouped(): Promise<GetSkinsNotGrouped.Response>;
}
