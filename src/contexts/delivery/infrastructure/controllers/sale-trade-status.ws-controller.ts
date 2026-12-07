import type { CommandBus } from "@/packages/application/command-bus";
import type { SaleOfferWatch } from "../../application/sale-offer-watch";
import { SaleTradePhase } from "../../domain/sale-offer-follow-up/sale-trade-phase";
import type { TradeStatus } from "../http/csgoempire/types/trade-status";
import { CSG_ENDED_PHASES } from "../gateways/csg-ended-phases";
import { CheckSaleOfferCommand } from "../../application/check-sale-offer/check-sale-offer.command";
import type { CsgDeliveryWsClient } from "../ws/csgoempire/csg-delivery.ws-client";
import type { DepositStatusUpdate, SaleTradeStatusEvent } from "../ws/csgoempire/trade-status";

const TRADE_STATUS = "trade_status";
const DEPOSIT = "deposit";
const CANCELLING_PHASES: readonly SaleTradePhase[] = [SaleTradePhase.CANCELLED, SaleTradePhase.TIMED_OUT];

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
        const end = this.reportedEndOf(data.status);
        if (end) this.watch.reportEnd(offer.depositId, end);
        return [new CheckSaleOfferCommand(offer)];
    }

    private reportedEndOf(status?: TradeStatus): SaleTradePhase | undefined {
        const phase = status === undefined ? undefined : CSG_ENDED_PHASES.get(status);
        return phase && CANCELLING_PHASES.includes(phase) ? phase : undefined;
    }
}
