const ONE_ITEM = 1;

export const describeAddButton = (count: number) =>
    count === ONE_ITEM ? "Add wanted item" : `Add ${count} wanted items`;
