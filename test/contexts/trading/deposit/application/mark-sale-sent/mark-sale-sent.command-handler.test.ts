import type { Container } from "inversify";
import { CLOCK, LOGGER } from "@/packages/external/di/packages.identifiers";
import {
    ACTIVE_DEPOSITS_GATEWAY,
    DEPOSIT_ACTIONS_GATEWAY,
    MARK_SALE_SENT_HANDLER,
    RETRY_DELAY,
    SALE_PROGRESS,
} from "@/contexts/trading/deposit/external/di/deposit.identifiers";
import { MarkSaleSentCommand } from "@/contexts/trading/deposit/application/mark-sale-sent/mark-sale-sent.command";
import { MarkSaleSentCommandHandler } from "@/contexts/trading/deposit/application/mark-sale-sent/mark-sale-sent.command-handler";
import { CsgUnavailableError } from "@/contexts/trading/deposit/application/csg-unavailable.error";
import { CsgRateLimitedError } from "@/contexts/trading/deposit/application/csg-rate-limited.error";
import { CsgRefusedError } from "@/contexts/trading/deposit/application/csg-refused.error";
import { UnknownAccountError } from "@/contexts/trading/deposit/application/unknown-account.error";
import { ClockFakeAdapter } from "../../../../../packages/external/clock/clock.fake-adapter";
import { depositTestContainer } from "../../__builders__/deposit-test-container.builder";
import { RetryDelayFakeAdapter } from "../../external/scheduling/retry-delay.fake-adapter";
import { DEPOSITOR_ACCOUNT_ID } from "../../external/ws/csgoempire/csg-deposit.ws-client.fake-adapter";
import {
    activeDeposit,
    DEPOSIT_EXPIRES_AT,
    DEPOSIT_ID,
} from "../../external/http/csgoempire/__mocks__/active-trades.mock";

const OTHER_ACCOUNT_ID = 1;
const TRADE_OFFER_ID = "7712345678";
const RESENT_OFFER_ID = "7712345999";
const MS_IN_SECOND = 1000;
const DEADLINE_MS = DEPOSIT_EXPIRES_AT * MS_IN_SECOND;
const SENT = { status: 5, status_message: "Sent" } as const;
const ALERT_PREFIX = "[DEPOSIT ALERT]";
const RETRIES = MarkSaleSentCommandHandler.BACKOFF_MS.length;
const unavailable = () => new CsgUnavailableError("mark", "rate limited");
const command = (accountId = DEPOSITOR_ACCOUNT_ID) => new MarkSaleSentCommand(accountId, DEPOSIT_ID, TRADE_OFFER_ID);

let container: Container;

const quietContainer = (scenario: Parameters<typeof depositTestContainer>[0]) => {
    const quiet = depositTestContainer(scenario);
    jest.spyOn(quiet.get(LOGGER), "log").mockImplementation(() => {});
    jest.spyOn(quiet.get(LOGGER), "error").mockImplementation(() => {});
    return quiet;
};

const markSpyOf = () => jest.spyOn(container.get(DEPOSIT_ACTIONS_GATEWAY), "markAsSent");

describe("MarkSaleSentCommandHandler", () => {
    beforeEach(() => {
        container = depositTestContainer();
        jest.spyOn(container.get(LOGGER), "error").mockImplementation(() => {});
        jest.spyOn(container.get(LOGGER), "log").mockImplementation(() => {});
    });

    it("Should mark a deposit whose buyer waits for the item as sent", async () => {
        const markSpy = markSpyOf();

        await container.get(MARK_SALE_SENT_HANDLER).handle(command());

        expect(markSpy).toHaveBeenCalledWith(DEPOSIT_ID);
    });

    it("Should remember the offer sent for the deposit", async () => {
        await container.get(MARK_SALE_SENT_HANDLER).handle(command());

        const offer = container.get(SALE_PROGRESS).sentOfferOf(DEPOSIT_ID);

        expect(offer).toBe(TRADE_OFFER_ID);
    });

    it("Should mark a deposit as sent only once", async () => {
        const markSpy = markSpyOf();
        await container.get(MARK_SALE_SENT_HANDLER).handle(command());

        await container.get(MARK_SALE_SENT_HANDLER).handle(command());

        expect(markSpy).toHaveBeenCalledTimes(1);
    });

    it("Should mark the deposit again for an offer re-sent after the buyer declined", async () => {
        const markSpy = markSpyOf().mockResolvedValue();
        await container.get(MARK_SALE_SENT_HANDLER).handle(command());

        await container
            .get(MARK_SALE_SENT_HANDLER)
            .handle(new MarkSaleSentCommand(DEPOSITOR_ACCOUNT_ID, DEPOSIT_ID, RESENT_OFFER_ID));

        expect(markSpy).toHaveBeenCalledTimes(2);
    });

    it("Should not mark a deposit CSGOEmpire no longer waits for", async () => {
        container = quietContainer({ deposits: [activeDeposit(SENT)] });
        const markSpy = markSpyOf();

        await container.get(MARK_SALE_SENT_HANDLER).handle(command());

        expect(markSpy).not.toHaveBeenCalled();
    });

    it("Should remember the sent offer even when CSGOEmpire can't be read", async () => {
        jest.spyOn(container.get(ACTIVE_DEPOSITS_GATEWAY), "listActive").mockRejectedValue(
            new CsgRateLimitedError("list the active deposits", "Too Many Requests"),
        );

        const marking = container.get(MARK_SALE_SENT_HANDLER).handle(command());

        await expect(marking).rejects.toBeInstanceOf(CsgRateLimitedError);
        expect(container.get(SALE_PROGRESS).sentOfferOf(DEPOSIT_ID)).toBe(TRADE_OFFER_ID);
    });

    it("Should not mark a deposit CSGOEmpire no longer lists", async () => {
        container = quietContainer({ deposits: [] });
        const markSpy = markSpyOf();

        await container.get(MARK_SALE_SENT_HANDLER).handle(command());

        expect(markSpy).not.toHaveBeenCalled();
    });

    it("Should refuse an account the bot doesn't sell for", async () => {
        const marking = container.get(MARK_SALE_SENT_HANDLER).handle(command(OTHER_ACCOUNT_ID));

        await expect(marking).rejects.toBeInstanceOf(UnknownAccountError);
    });

    describe("when CSGOEmpire fails", () => {
        it("Should retry after a backoff when CSGOEmpire is unavailable", async () => {
            const markSpy = markSpyOf().mockRejectedValueOnce(unavailable());

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect(markSpy).toHaveBeenCalledTimes(2);
            expect((container.get(RETRY_DELAY) as RetryDelayFakeAdapter).waits).toEqual([
                MarkSaleSentCommandHandler.BACKOFF_MS[0],
            ]);
        });

        it("Should give up after the last retry", async () => {
            const markSpy = markSpyOf().mockRejectedValue(unavailable());

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect(markSpy).toHaveBeenCalledTimes(RETRIES + 1);
        });

        it("Should alert when marking fails for good", async () => {
            markSpyOf().mockRejectedValue(unavailable());
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining(ALERT_PREFIX));
        });

        it("Should let a later attempt mark it after failing for good", async () => {
            const markSpy = markSpyOf().mockRejectedValue(unavailable());
            await container.get(MARK_SALE_SENT_HANDLER).handle(command());
            markSpy.mockResolvedValue();

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect(markSpy).toHaveBeenLastCalledWith(DEPOSIT_ID);
            expect(markSpy).toHaveBeenCalledTimes(RETRIES + 2);
        });

        it("Should wait out CSGOEmpire's rate limit before retrying", async () => {
            markSpyOf().mockRejectedValueOnce(new CsgRateLimitedError("mark", "Too Many Requests")).mockResolvedValue();

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect((container.get(RETRY_DELAY) as RetryDelayFakeAdapter).waits).toEqual([
                CsgRateLimitedError.RETRY_AFTER_MS,
            ]);
        });

        it("Should not retry when CSGOEmpire refuses", async () => {
            const markSpy = markSpyOf().mockRejectedValue(new CsgRefusedError("mark", "{}"));

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect(markSpy).toHaveBeenCalledTimes(1);
        });
    });

    describe("around the deadline", () => {
        it("Should not mark once the deadline has passed", async () => {
            container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(DEADLINE_MS));
            const markSpy = markSpyOf();

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect(markSpy).not.toHaveBeenCalled();
        });

        it("Should alert that the deadline passed before marking", async () => {
            container.rebind(CLOCK).toConstantValue(new ClockFakeAdapter(DEADLINE_MS));
            const alertSpy = jest.spyOn(container.get(LOGGER), "error");

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect(alertSpy).toHaveBeenCalledWith(expect.stringContaining(ALERT_PREFIX));
        });

        it("Should stop retrying when the deadline passes during a backoff", async () => {
            const clock = new ClockFakeAdapter(DEADLINE_MS - 1);
            container.rebind(CLOCK).toConstantValue(clock);
            container.rebind(RETRY_DELAY).toConstantValue(new RetryDelayFakeAdapter(clock));
            const markSpy = markSpyOf().mockRejectedValue(unavailable());

            await container.get(MARK_SALE_SENT_HANDLER).handle(command());

            expect(markSpy).toHaveBeenCalledTimes(1);
        });
    });
});
