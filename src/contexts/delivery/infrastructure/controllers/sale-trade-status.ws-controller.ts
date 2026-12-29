import type { CommandBus } from "@/packages/application/command-bus";
import type { SaleOfferWatch } from "../../application/sale-offer-watch";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";
import { CSG_ENDED_PHASES, CSG_LIVE_STATUSES } from "../gateways/csg-ended-phases";
import { CheckSaleOfferCommand } from "../../application/check-sale-offer/check-sale-offer.command";
import type { CsgDeliveryWsClient } from "../ws/csgoempire/csg-delivery.ws-client";
import type { DepositStatusUpdate, SaleTradeStatusEvent } from "../ws/csgoempire/trade-status";

const TRADE_STATUS = "trade_status";
const DEPOSIT = "deposit";
const MS_IN_SECOND = 1000;

export class SaleTradeStatusWsController {
    constructor(
        wsClient: CsgDeliveryWsClient,
        private readonly watch: SaleOfferWatch,
        private readonly commandBus: CommandBus,
    ) {
        wsClient.on(TRADE_STATUS, (updates: unknown) => this.handleUpdates(updates));
    }

    private handleUpdates(updates: unknown): Promise<void> {
        if (!Array.isArray(updates)) return Promise.resolve();
        return this.checksOf(updates).reduce(
            (previous, check) => previous.then(() => this.commandBus.dispatch(check)),
            Promise.resolve(),
        );
    }

    private checksOf(updates: SaleTradeStatusEvent): CheckSaleOfferCommand[] {
        return updates
            .filter((update): update is DepositStatusUpdate => update?.type === DEPOSIT)
            .flatMap((update) => this.checkOf(update));
    }

    private checkOf({ data }: DepositStatusUpdate): CheckSaleOfferCommand[] {
        const offer = this.watch.find(data?.id);
        if (!offer) return [];
        const phase = this.phaseOf(data.status);
        if (phase) this.watch.reportPhase(offer.depositId, phase);
        const expiresAt = data.metadata?.expires_at;
        if (expiresAt !== undefined) this.watch.reportDeadline(offer.depositId, expiresAt * MS_IN_SECOND);
        return [new CheckSaleOfferCommand(offer)];
    }

    private phaseOf(status?: TradeStatus): SaleTradePhase | undefined {
        if (status === undefined) return undefined;
        const ended = CSG_ENDED_PHASES.get(status);
        if (ended) return ended;
        return CSG_LIVE_STATUSES.includes(status) ? SaleTradePhase.IN_PROGRESS : undefined;
    }
}
