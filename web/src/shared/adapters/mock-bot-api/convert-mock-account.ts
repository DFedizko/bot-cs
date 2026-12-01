import type { Currency } from "@/shared/model/currency/currency";
import type { MockAccount } from "./mock-account";
import { toMockMinorUnits } from "./to-mock-minor-units";

export const convertMockAccount = (account: MockAccount, currency: Currency): MockAccount => {
    const { total, reserved, available } = account.balance;
    return {
        ...account,
        balance: {
            total: toMockMinorUnits(total, currency),
            reserved: toMockMinorUnits(reserved, currency),
            available: toMockMinorUnits(available, currency),
        },
    };
};
