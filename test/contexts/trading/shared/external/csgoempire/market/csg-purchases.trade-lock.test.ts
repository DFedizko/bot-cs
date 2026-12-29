import type { TradeWithdrawal } from "@/contexts/delivery/infrastructure/http/csgoempire/types/trade-withdrawal";
import { lot, LOT_ID, openMarket, START } from "./__builders__/market.builder";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const WEEK_MS = 7 * 24 * HOUR_MS;
const SECONDS = 1000;
const REVERSIBLE = 13;
const SHOWN_AFTER_MS = 2 * MINUTE_MS;
const TEN_PAST = 10;

let world: ReturnType<typeof openMarket>;

const withdrawals = async () => {
    const { data } = await world.http.get<{ data: { withdrawals: TradeWithdrawal[] } }>("/trading/user/trades");
    return data.withdrawals;
};
const lockEndShown = async () => (await withdrawals())[0]?.metadata.trade_protection_end_at;
const receive = (afterMs = 0) => {
    jest.advanceTimersByTime(afterMs);
    world.market.purchases.open(world.account, lot(), lot().priceCents);
    world.market.purchases.completes(LOT_ID);
};

describe("CSGOEmpire purchases still trade locked, seen on real ones", () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: START });
        world = openMarket();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("Should stay among the active trades, without the lock's end at first", async () => {
        receive();

        const [trade] = await withdrawals();

        expect(trade.status).toBe(REVERSIBLE);
        expect(trade.metadata).not.toHaveProperty("trade_protection_end_at");
    });

    it.each([0, 9, 10, 11, 40, 59])(
        "Should end at 10 minutes past an hour, 10 to 70 minutes after 7 days, received at minute %i",
        async (minute) => {
            receive(minute * MINUTE_MS);
            const weekLater = Date.now() + WEEK_MS;
            jest.advanceTimersByTime(SHOWN_AFTER_MS);

            const endsAt = (await lockEndShown())! * SECONDS;

            expect(new Date(endsAt).getUTCMinutes()).toBe(TEN_PAST);
            expect(endsAt - weekLater).toBeWithin(TEN_PAST * MINUTE_MS, TEN_PAST * MINUTE_MS + HOUR_MS);
        },
    );

    it("Should leave the active trades once the lock ends", async () => {
        receive();
        jest.advanceTimersByTime(WEEK_MS + 2 * HOUR_MS);

        expect(await withdrawals()).toEqual([]);
    });
});
