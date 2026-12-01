import type { paths } from "@/shared/api/bot-api";
import type { HttpClient } from "@/shared/lib/http/http-client";
import type { Currency } from "@/shared/model/currency/currency";
import type { Account } from "../../model/account";
import type { AccountsService } from "../ports/accounts.service";

type AccountsBody = paths["/accounts"]["get"]["responses"][200]["content"]["application/json"];
type AccountBody = AccountsBody["items"][number];

const ACCOUNTS_PATH = "/accounts";

export class AccountsHttpService implements AccountsService {
    constructor(private readonly http: HttpClient) {}

    async list(currency: Currency): Promise<Array<Account>> {
        const body = await this.http.get<AccountsBody>(ACCOUNTS_PATH, { query: { currency } });
        return body.items.map((item) => this.toAccount(item, body.currency ?? currency));
    }

    private toAccount({ id, name, balance }: AccountBody, currency: Currency): Account {
        return { id, name, balance: balance.total, currency };
    }
}
