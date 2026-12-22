import { ItemNameMemory } from "@/packages/external/logging/readable/item-name.memory";

const CAPACITY = 2;
const OLDEST = { depositId: 1, itemName: "Oldest" };
const NEWER = { depositId: 2, itemName: "Newer" };
const NEWEST = { depositId: 3, itemName: "Newest" };

let memory: ItemNameMemory;

describe("ItemNameMemory", () => {
    beforeEach(() => {
        memory = new ItemNameMemory(CAPACITY);
    });

    it("Should know the name of the line itself", () => {
        const name = memory.nameOf(OLDEST);

        expect(name).toBe("Oldest");
    });

    it("Should recall the name by the auction's id", () => {
        memory.nameOf(OLDEST);

        const name = memory.nameOf({ auctionId: OLDEST.depositId });

        expect(name).toBe("Oldest");
    });

    it("Should forget the oldest name when it is full", () => {
        [OLDEST, NEWER, NEWEST].forEach((fields) => memory.nameOf(fields));

        const names = [OLDEST, NEWER, NEWEST].map(({ depositId }) => memory.nameOf({ depositId }));

        expect(names).toEqual([undefined, "Newer", "Newest"]);
    });

    it("Should keep a name that is still being used", () => {
        [OLDEST, NEWER].forEach((fields) => memory.nameOf(fields));
        memory.nameOf({ depositId: OLDEST.depositId });
        memory.nameOf(NEWEST);

        const name = memory.nameOf({ depositId: OLDEST.depositId });

        expect(name).toBe("Oldest");
    });

    it("Should not mistake a trade for a deposit with the same number", () => {
        memory.nameOf(OLDEST);

        const name = memory.nameOf({ tradeId: OLDEST.depositId });

        expect(name).toBeUndefined();
    });

    it("Should learn the name of a trade from a line that names its deposit", () => {
        memory.nameOf(OLDEST);
        memory.nameOf({ depositId: OLDEST.depositId, tradeId: 9 });

        const name = memory.nameOf({ tradeId: 9 });

        expect(name).toBe("Oldest");
    });
});
