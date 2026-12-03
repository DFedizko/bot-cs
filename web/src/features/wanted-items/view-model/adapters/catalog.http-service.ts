import type { paths } from "@/shared/api/bot-api";
import type { HttpClient } from "@/shared/lib/http/http-client";
import type { CatalogPage } from "../../model/catalog-page";
import type { CatalogWears } from "../../model/catalog-wears";
import type { CatalogService } from "../ports/catalog.service";

type CatalogBody = paths["/catalog/items"]["get"]["responses"][200]["content"]["application/json"];
type WearsBody = paths["/catalog/items/wears"]["get"]["responses"][200]["content"]["application/json"];

export class CatalogHttpService implements CatalogService {
    static readonly PATH = "/catalog/items";
    static readonly WEARS_PATH = "/catalog/items/wears";
    static readonly PAGE_SIZE = 25;

    constructor(private readonly http: HttpClient) {}

    search(query: string, page: number): Promise<CatalogPage> {
        return this.http.get<CatalogBody>(CatalogHttpService.PATH, {
            query: { q: query, page, pageSize: CatalogHttpService.PAGE_SIZE },
        });
    }

    listWears(marketHashName: string): Promise<CatalogWears> {
        return this.http.get<WearsBody>(CatalogHttpService.WEARS_PATH, { query: { marketHashName } });
    }
}
