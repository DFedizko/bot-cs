import { logged } from "@/__builders__/logged.builder";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";
import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import {
    PURCHASE_ATTEMPTS_DAO,
    RECORD_PURCHASE_ATTEMPT_HANDLER,
} from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { RecordPurchaseAttemptCommand } from "@/contexts/trade-records/application/record-purchase-attempt/record-purchase-attempt.command";
import { PurchaseAttemptKind } from "@/contexts/shared-kernel/events/purchase-attempt-kind";
import { BotAttemptKind } from "@/contexts/trade-records/domain/trade-record/bot-attempt";
import {
    ACCOUNT_ID,
    BOUGHT_AT,
    BOUGHT_DEPOSIT_ID,
} from "../../domain/trade-record/__builders__/trade-record-history.builder";

const FIRST_BID_CENTS = 3647;
const COUNTER_BID_CENTS = 3684;
const FIXED_PRICE_CENTS = 4024;

const recordAttempt = (valueCents = FIRST_BID_CENTS, kind = PurchaseAttemptKind.BID) =>
    new RecordPurchaseAttemptCommand({
        accountId: ACCOUNT_ID,
        depositId: BOUGHT_DEPOSIT_ID,
        kind,
        valueCents,
        at: BOUGHT_AT,
    });

const withdrawal = () => recordAttempt(FIXED_PRICE_CENTS, PurchaseAttemptKind.WITHDRAWAL);

const attemptsKept = async () =>
    (await container.get(PURCHASE_ATTEMPTS_DAO).findAll(ACCOUNT_ID, BOUGHT_DEPOSIT_ID)).map(({ kind, valueCents }) => ({
        kind,
        valueCents,
    }));

let container: Container;

describe("RecordPurchaseAttemptCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should remember the bid the account placed on the deposit", async () => {
        await container.get(RECORD_PURCHASE_ATTEMPT_HANDLER).handle(recordAttempt());

        expect(await attemptsKept()).toEqual([{ kind: BotAttemptKind.BID, valueCents: FIRST_BID_CENTS }]);
    });

    it("Should remember every bid the account placed on the deposit", async () => {
        const handler = container.get(RECORD_PURCHASE_ATTEMPT_HANDLER);
        await handler.handle(recordAttempt());

        await handler.handle(recordAttempt(COUNTER_BID_CENTS));

        expect(await attemptsKept()).toEqual([
            { kind: BotAttemptKind.BID, valueCents: FIRST_BID_CENTS },
            { kind: BotAttemptKind.BID, valueCents: COUNTER_BID_CENTS },
        ]);
    });

    it("Should remember the same bid only once", async () => {
        const handler = container.get(RECORD_PURCHASE_ATTEMPT_HANDLER);
        await handler.handle(recordAttempt());

        await handler.handle(recordAttempt());

        expect(await attemptsKept()).toHaveLength(1);
    });

    it("Should remember a withdrawal at its fixed price", async () => {
        await container.get(RECORD_PURCHASE_ATTEMPT_HANDLER).handle(withdrawal());

        expect(await attemptsKept()).toEqual([{ kind: BotAttemptKind.WITHDRAWAL, valueCents: FIXED_PRICE_CENTS }]);
    });

    it("Should remember the same withdrawal only once", async () => {
        const handler = container.get(RECORD_PURCHASE_ATTEMPT_HANDLER);
        await handler.handle(withdrawal());

        await handler.handle(withdrawal());

        expect(await attemptsKept()).toHaveLength(1);
    });

    it("Should log the attempt it recorded with its kind and value", async () => {
        await container.get(RECORD_PURCHASE_ATTEMPT_HANDLER).handle(withdrawal());

        expect(logged(container).entriesOf(TRADE_RECORD_LOG_EVENTS.ATTEMPT_RECORDED)).toEqual([
            {
                level: "info",
                event: TRADE_RECORD_LOG_EVENTS.ATTEMPT_RECORDED,
                fields: {
                    accountId: ACCOUNT_ID,
                    depositId: BOUGHT_DEPOSIT_ID,
                    kind: BotAttemptKind.WITHDRAWAL,
                    valueCents: FIXED_PRICE_CENTS,
                },
            },
        ]);
    });
});
