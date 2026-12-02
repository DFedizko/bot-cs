export type InfinitePage<TItem> = {
    items: Array<TItem>;
    page: number;
    pageSize: number;
    total: number;
};
