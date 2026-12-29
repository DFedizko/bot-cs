import type { Logger } from "@/packages/application/logger";
import { TRADE_RECORD_LOG_EVENTS } from "../trade-record.log-events";
import { TradeRecord } from "../../domain/trade-record/trade-record";
import type { PurchaseProps } from "../../domain/trade-record/trade-record-opening";
import type { Fact } from "@/packages/building-blocks/fact";
import { FactKeys } from "../fact-keys";
import type { TradeRecordRepository } from "../trade-record.repository";
import type { PurchaseAttemptsDao } from "../purchase-attempts.dao";
import type { RecordPurchaseProps } from "./record-purchase.command";
import { BotAttempt, type BotAttemptKind } from "../../domain/trade-record/bot-attempt";
import { TradeRecordOrigin } from "../../domain/trade-record/trade-record-origin";
import { WonByTheBot } from "../../domain/trade-record/won-by-the-bot";

type LoggedAttempt = { kind: BotAttemptKind; valueCents: number | null };

export class PurchaseRecordOpener {
    private static readonly OPENED = "opened";
    private static readonly ATTEMPT_MATCHES = "bot_attempt_matches";
    private static readonly NO_ATTEMPT = "no_bot_attempt";
    private static readonly NO_MATCH = "no_attempt_matches_price";

    constructor(
        private readonly repository: TradeRecordRepository.FindByPurchaseId,
        private readonly attempts: PurchaseAttemptsDao.FindAll,
        private readonly logger: Logger,
    ) {}

    async findOrOpen(purchase: RecordPurchaseProps): Promise<TradeRecord> {
        const known = await this.repository.findByPurchaseId(purchase.purchaseId);
        if (known) return known;
        const opened = FactKeys.ofPurchase(purchase.purchaseId, PurchaseRecordOpener.OPENED, purchase.at);
        return this.open(purchase, opened);
    }

    private async open(purchase: RecordPurchaseProps, opened: Fact): Promise<TradeRecord> {
        const wonByTheBot = await this.isWonByTheBot(purchase);
        const props = this.propsOf(purchase);
        return wonByTheBot ? TradeRecord.open(props, opened) : TradeRecord.openByHand(props, opened);
    }

    private async isWonByTheBot(purchase: RecordPurchaseProps): Promise<boolean> {
        const found = await this.attempts.findAll(purchase.accountId, purchase.depositId);
        const attempts = found.map(({ kind, valueCents }) => ({ kind, valueCents }));
        const botAttempts = attempts.map(({ kind, valueCents }) => BotAttempt.of(kind, valueCents));
        const won = new WonByTheBot(botAttempts).isSatisfiedBy(purchase.purchaseCents);
        this.logOrigin(purchase, attempts, won);
        return won;
    }

    private logOrigin(purchase: RecordPurchaseProps, attempts: LoggedAttempt[], won: boolean): void {
        const { accountId, depositId, purchaseId, purchaseCents } = purchase;
        this.logger.info(TRADE_RECORD_LOG_EVENTS.ORIGIN_DECIDED, {
            accountId,
            depositId,
            purchaseId,
            purchaseCents,
            origin: won ? TradeRecordOrigin.BOT : TradeRecordOrigin.MANUAL,
            reason: this.originReasonOf(attempts, won),
            attempts,
        });
    }

    private originReasonOf(attempts: LoggedAttempt[], won: boolean): string {
        if (won) return PurchaseRecordOpener.ATTEMPT_MATCHES;
        if (!attempts.length) return PurchaseRecordOpener.NO_ATTEMPT;
        return PurchaseRecordOpener.NO_MATCH;
    }

    private propsOf(purchase: RecordPurchaseProps): PurchaseProps {
        return {
            accountId: purchase.accountId,
            marketHashName: purchase.marketHashName,
            wearFloat: purchase.wearFloat,
            purchaseId: purchase.purchaseId,
            purchaseCents: purchase.purchaseCents,
            purchaseReferenceCents: purchase.purchaseReferenceCents,
        };
    }
}
