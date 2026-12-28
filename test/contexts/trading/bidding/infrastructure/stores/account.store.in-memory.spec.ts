import { AccountStoreInMemory } from "@/contexts/trading/bidding/infrastructure/stores/account.store.in-memory";

const MAIN_ID = 9000003;
const ALT_ID = 9000004;

const record = (id: number, name: string) => ({
    id,
    name,
    totalAmount: 1248036,
    reservations: { 288767047: 17149 },
    balance: { total: 1248036, reserved: 17149, available: 1230887 },
});

describe("AccountStoreInMemory", () => {
    it("Should find a record by id", () => {
        const store = new AccountStoreInMemory();
        store.put(record(MAIN_ID, "Sample main"));

        const found = store.find(MAIN_ID);

        expect(found).toEqual(record(MAIN_ID, "Sample main"));
    });

    it("Should find nothing for an unknown id", () => {
        const store = new AccountStoreInMemory();

        const found = store.find(MAIN_ID);

        expect(found).toBeUndefined();
    });

    it("Should list every record in the order they were first put", () => {
        const store = new AccountStoreInMemory();
        store.put(record(MAIN_ID, "Sample main"));
        store.put(record(ALT_ID, "Sample alt"));
        store.put(record(MAIN_ID, "Sample main renamed"));

        const records = store.list();

        expect(records).toEqual([record(MAIN_ID, "Sample main renamed"), record(ALT_ID, "Sample alt")]);
    });
});
