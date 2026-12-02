export type InfiniteFetch = { kind: "none" } | { kind: "next" } | { kind: "previous" } | { kind: "jump"; page: number };
