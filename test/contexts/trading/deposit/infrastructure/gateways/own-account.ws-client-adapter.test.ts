import type { Container } from "inversify";
import { OWN_ACCOUNT } from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";

const OTHER_ACCOUNT_ID = 1;

let container: Container;

describe("OwnAccountWsClientAdapter", () => {
    beforeEach(() => {
        container = depositTestContainer();
    });

    it("Should accept the account the CSGOEmpire session belongs to", () => {
        const verifying = () => container.get(OWN_ACCOUNT).verify(DEPOSITOR_ACCOUNT_ID);

        expect(verifying).not.toThrow();
    });

    it("Should reject any other account", () => {
        const verifying = () => container.get(OWN_ACCOUNT).verify(OTHER_ACCOUNT_ID);

        expect(verifying).toThrow(UnknownAccountError);
    });
});
