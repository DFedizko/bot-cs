import type { paths } from "@/shared/api/bot-api";
import type { HttpClient, HttpQuery } from "@/shared/lib/http/http-client";
import type { Currency } from "@/shared/model/currency/currency";
import { HttpError } from "@/shared/lib/http/http-error";
import { AlreadyWantedError } from "../../model/already-wanted.error";
import type { MaxFor } from "../../model/max-for";
import type { NewWantedItem } from "../../model/new-wanted-item";
import { NoLongerWantedError } from "../../model/no-longer-wanted.error";
import type { WantedItemChanges } from "../../model/wanted-item-changes";
import type { WantedItem } from "../../model/wanted-item";
import type { WantedItemsPage } from "../../model/wanted-items-page";
import type { WantedItemsQuery } from "../../model/wanted-items-query";
import type { WantedItemsService } from "../ports/wanted-items.service";

type ListOperation = paths["/accounts/{accountId}/wanted-items"]["get"];
type WantedItemsBody = ListOperation["responses"][200]["content"]["application/json"];
type WantedItemBody = WantedItemsBody["items"][number];
type EnabledBody = NonNullable<
    paths["/accounts/{accountId}/wanted-items/{name}/enabled"]["patch"]["requestBody"]
>["content"]["application/json"];
type AddBody = NonNullable<
    paths["/accounts/{accountId}/wanted-items"]["post"]["requestBody"]
>["content"]["application/json"];
type EditBody = NonNullable<
    paths["/accounts/{accountId}/wanted-items/{name}"]["patch"]["requestBody"]
>["content"]["application/json"];

export class WantedItemsHttpService implements WantedItemsService {
    static readonly CONFLICT = 409;
    static readonly NOT_FOUND = 404;

    constructor(private readonly http: HttpClient) {}

    list(accountId: string, query: WantedItemsQuery, currency: Currency): Promise<WantedItemsPage> {
        return this.readPage(accountId, query, currency);
    }

    findByNames(accountId: string, names: ReadonlyArray<string>, currency: Currency): Promise<WantedItemsPage> {
        return this.readPage(accountId, { names, pageSize: names.length }, currency);
    }

    private async readPage(accountId: string, query: HttpQuery, currency: Currency): Promise<WantedItemsPage> {
        const path = this.wantedItemsPath(accountId);
        const body = await this.http.get<WantedItemsBody>(path, { query: { ...query, currency } });
        const listed = body.currency ?? currency;
        return { ...body, items: body.items.map((item) => this.toWantedItem(item, listed)) };
    }

    async setEnabled(accountId: string, name: string, enabled: boolean): Promise<void> {
        await this.http.patch<void, EnabledBody>(this.enabledPath(accountId, name), { body: { enabled } });
    }

    async add(accountId: string, { name, maxFor }: NewWantedItem): Promise<void> {
        await this.http
            .post<void, AddBody>(this.wantedItemsPath(accountId), { body: { name, maxFor } })
            .catch((error: unknown) => this.rejectAdd(error, name));
    }

    async edit(accountId: string, name: string, changes: WantedItemChanges): Promise<void> {
        await this.http
            .patch<void, EditBody>(this.itemPath(accountId, name), { body: changes })
            .catch((error: unknown) => this.rejectEdit(error, name));
    }

    async remove(accountId: string, name: string): Promise<void> {
        await this.http
            .delete<void>(this.itemPath(accountId, name))
            .catch((error: unknown) => this.ignoreMissing(error));
    }

    private rejectAdd(error: unknown, name: string): never {
        if (error instanceof HttpError && error.status === WantedItemsHttpService.CONFLICT)
            throw new AlreadyWantedError(name);
        throw error;
    }

    private rejectEdit(error: unknown, name: string): never {
        if (error instanceof HttpError && error.status === WantedItemsHttpService.NOT_FOUND)
            throw new NoLongerWantedError(name);
        throw error;
    }

    private ignoreMissing(error: unknown): void {
        if (error instanceof HttpError && error.status === WantedItemsHttpService.NOT_FOUND) return;
        throw error;
    }

    private wantedItemsPath(accountId: string): string {
        return `/accounts/${encodeURIComponent(accountId)}/wanted-items`;
    }

    private toWantedItem(item: WantedItemBody, currency: Currency): WantedItem {
        const { name, maxFor, enabled, addedAt, catalog } = item;
        return { name, maxFor: this.toMaxFor(maxFor, currency), enabled, addedAt, catalog };
    }

    private toMaxFor(maxFor: WantedItemBody["maxFor"], currency: Currency): MaxFor {
        return maxFor.type === "percentage"
            ? { type: "percentage", value: Number(maxFor.value) }
            : { type: "value", value: maxFor.value, currency };
    }

    private itemPath(accountId: string, name: string): string {
        return `${this.wantedItemsPath(accountId)}/${encodeURIComponent(name)}`;
    }

    private enabledPath(accountId: string, name: string): string {
        return `${this.itemPath(accountId, name)}/enabled`;
    }
}
