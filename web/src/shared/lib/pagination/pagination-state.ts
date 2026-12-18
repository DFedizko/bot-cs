export type PaginationState = {
    page: number;
    pageCount: number;
    pageSize: number;
    pageSizes: ReadonlyArray<number>;
    from: number;
    to: number;
    total: number;
};
