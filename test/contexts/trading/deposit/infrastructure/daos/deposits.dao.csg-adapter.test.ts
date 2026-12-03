import type { Container } from "inversify";
import { DEPOSITS_DAO } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { CsgUnavailableError } from "@/contexts/trading/deposit/application/csg-unavailable.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import {
    activeDeposit,
    DEPOSIT_EXPIRES_AT,
    DEPOSIT_ID,
    DEPOSIT_ITEM_ID,
    DEPOSIT_MARKET_NAME,
    DEPOSIT_VALUE,
} from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;
const OTHER_DEPOSIT_ID = 292732111;
const MS_IN_SECOND = 1000;
const FIRST_PAGE = { page: 1, pageSize: 20 };
const SECOND_PAGE_OF_ONE = { page: 2, pageSize: 1 };
const LISTED = { status: 2, status_message: "Processing" } as const;

let container: Container;

describe("DepositsDaoCsgAdapter", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should list the active deposits with what the caller shows", async () => {
        const page = await container.get(DEPOSITS_DAO).list(DEPOSITOR_ACCOUNT_ID, FIRST_PAGE);

        expect(page).toEqual({
            items: [
                {
                    depositId: DEPOSIT_ID,
                    itemId: DEPOSIT_ITEM_ID,
                    marketHashName: DEPOSIT_MARKET_NAME,
                    coinValue: DEPOSIT_VALUE,
                    status: 3,
                    statusMessage: "Sending",
                    deadline: new Date(DEPOSIT_EXPIRES_AT * MS_IN_SECOND).toISOString(),
                },
            ],
            ...FIRST_PAGE,
            total: 1,
        });
    });

    it("Should show no deadline and no message for a deposit CSGOEmpire hasn't sold", async () => {
        const { metadata, ...listed } = activeDeposit(LISTED);
        container = depositTestContainer({
            deposits: [{ ...listed, metadata: { ...metadata, expires_at: undefined } }],
        });

        const { items } = await container.get(DEPOSITS_DAO).list(DEPOSITOR_ACCOUNT_ID, FIRST_PAGE);

        expect(items[0]).toMatchObject({ deadline: null, statusMessage: LISTED.status_message });
    });

    it("Should page the deposits", async () => {
        container = depositTestContainer({ deposits: [activeDeposit(), activeDeposit({ id: OTHER_DEPOSIT_ID })] });

        const page = await container.get(DEPOSITS_DAO).list(DEPOSITOR_ACCOUNT_ID, SECOND_PAGE_OF_ONE);

        expect(page).toMatchObject({ items: [{ depositId: OTHER_DEPOSIT_ID }], total: 2 });
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const listing = container.get(DEPOSITS_DAO).list(OTHER_ACCOUNT_ID, FIRST_PAGE);

        await expect(listing).rejects.toBeInstanceOf(UnknownAccountError);
    });

    it("Should report CSGOEmpire as unavailable when it fails", async () => {
        container = depositTestContainer({ failure: "server-error" });

        const listing = container.get(DEPOSITS_DAO).list(DEPOSITOR_ACCOUNT_ID, FIRST_PAGE);

        await expect(listing).rejects.toBeInstanceOf(CsgUnavailableError);
    });
});
