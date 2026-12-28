import type { MockAccount } from "./mock-account";

export const MOCK_ACCOUNT_EXAMPLES: ReadonlyArray<MockAccount> = [
    { id: "9000003", name: "Sample main", balance: { total: 1248036, reserved: 17149, available: 1230887 } },
    { id: "9000004", name: "Sample alt", balance: { total: 86500, reserved: 0, available: 86500 } },
];
