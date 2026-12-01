export type CatalogFetch = { kind: "none" } | { kind: "next" } | { kind: "previous" } | { kind: "jump"; page: number };
