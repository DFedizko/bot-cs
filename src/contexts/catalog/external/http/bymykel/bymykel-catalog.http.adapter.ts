import type { HttpClient } from "@/packages/infrastructure/http/http-client";
import type { ByMykelCatalogHttp } from "../../../infrastructure/http/bymykel/bymykel-catalog.http";
import type { GetSkinsNotGrouped } from "../../../infrastructure/http/bymykel/get-skins-not-grouped";

export class ByMykelCatalogHttpAdapter implements ByMykelCatalogHttp {
    static readonly BASE_URL = "https://raw.githubusercontent.com";
    static readonly SKINS_PATH = "/ByMykel/CSGO-API/main/public/api/en/skins_not_grouped.json";

    constructor(private readonly client: HttpClient) {}

    async getSkinsNotGrouped(): Promise<GetSkinsNotGrouped.Response> {
        const body = await this.client.get<GetSkinsNotGrouped.Response | string>(ByMykelCatalogHttpAdapter.SKINS_PATH);
        return typeof body === "string" ? JSON.parse(body) : body;
    }
}
