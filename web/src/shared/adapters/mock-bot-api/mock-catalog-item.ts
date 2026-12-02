import type { paths } from "@/shared/api/bot-api";

export type MockCatalogPage = paths["/catalog/items"]["get"]["responses"][200]["content"]["application/json"];

export type MockCatalogItem = MockCatalogPage["items"][number];
