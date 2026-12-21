import { Money } from "@/packages/domain-primitives/money";
import { COIN } from "@/contexts/shared-kernel/domain/currencies";
import type { CsgDeliveryWsClient } from "../ws/csgoempire/csg-delivery.ws-client";
import type {
    DecimalCoins,
    TradeStatusEvent,
    TradeStatusUpdate,
    TradeStatusWithdrawal,
} from "../ws/csgoempire/trade-status";
import type { TradeWithdrawal } from "../http/csgoempire/types/trade-withdrawal";
import type { WithdrawalTrackingDispatcher } from "./withdrawal-tracking.dispatcher";

const TRADE_STATUS = "trade_status";
const WITHDRAWAL = "withdrawal";

export class TradeStatusWsController {
    constructor(
        private readonly wsClient: CsgDeliveryWsClient,
        private readonly dispatcher: WithdrawalTrackingDispatcher,
    ) {
        wsClient.on(TRADE_STATUS, (updates: TradeStatusEvent) => this.handleUpdates(updates));
    }

    private handleUpdates(updates: TradeStatusEvent): Promise<void> {
        return updates
            .filter((update) => update.type === WITHDRAWAL)
            .reduce((previous, update) => previous.then(() => this.dispatch(update)), Promise.resolve());
    }

    private dispatch(update: TradeStatusUpdate): Promise<void> {
        return this.dispatcher.dispatchFor(this.wsClient.accountId, this.inCents(update.data));
    }

    private inCents(withdrawal: TradeStatusWithdrawal): TradeWithdrawal {
        const { item } = withdrawal;
        return {
            ...withdrawal,
            item: {
                ...item,
                market_value: this.centsOf(item.market_value),
                suggested_price: this.centsOf(item.suggested_price),
            },
        };
    }

    private centsOf(coins: DecimalCoins): number {
        return Money.fromDecimal({ amount: String(coins), currency: COIN }).toCents();
    }
}
