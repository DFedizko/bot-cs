const ONE = 1;
const COUNT_FORMAT = new Intl.NumberFormat("en-US");

export const describeResultCount = (count: number) =>
    `${COUNT_FORMAT.format(count)} ${count === ONE ? "result" : "results"}`;
