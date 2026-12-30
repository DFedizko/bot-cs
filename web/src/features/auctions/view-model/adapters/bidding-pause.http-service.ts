import type { paths } from "@/shared/api/bot-api";
import type { HttpClient } from "@/shared/lib/http/http-client";
import type { BiddingPauseService } from "../ports/bidding-pause.service";

type BiddingRoute = paths["/accounts/{accountId}/bidding"];
type PauseBody = BiddingRoute["get"]["responses"][200]["content"]["application/json"];
type ChangeBody = NonNullable<BiddingRoute["patch"]["requestBody"]>["content"]["application/json"];

const pathOf = (accountId: string) => `/accounts/${accountId}/bidding`;

export class BiddingPauseHttpService implements BiddingPauseService {
    constructor(private readonly http: HttpClient) {}

    read(accountId: string): Promise<PauseBody> {
        return this.http.get<PauseBody>(pathOf(accountId));
    }

    async change(accountId: string, paused: boolean): Promise<void> {
        await this.http.patch<unknown, ChangeBody>(pathOf(accountId), { body: { paused } });
    }
}
