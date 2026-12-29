import type { paths } from "@/shared/api/bot-api";
import type { HttpClient } from "@/shared/lib/http/http-client";
import type { WatchedItemsService } from "../ports/watched-items.service";

type WantedItemsBody =
    paths["/accounts/{accountId}/wanted-items"]["get"]["responses"][200]["content"]["application/json"];

const ONLY_THE_COUNT = { enabled: true, page: 1, pageSize: 1 };

export class WatchedItemsHttpService implements WatchedItemsService {
    constructor(private readonly http: HttpClient) {}

    async count(accountId: string): Promise<number> {
        const { total } = await this.http.get<WantedItemsBody>(`/accounts/${accountId}/wanted-items`, {
            query: ONLY_THE_COUNT,
        });
        return total;
    }
}
