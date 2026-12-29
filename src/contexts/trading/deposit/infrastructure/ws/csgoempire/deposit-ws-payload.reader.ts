import type { DepositStatusChange } from "../../../application/track-deposit-update/deposit-status-change";
import type { DepositFailureNotice } from "../../../application/alert-deposit-failure/deposit-failure-notice";
import { CsgRecommendedPrice } from "../../csg-recommended-price";
import { CsgTime } from "../../csg-time";

type Entry = Record<string, unknown>;

const DEPOSIT_TYPE = "deposit";

export class DepositWsPayloadReader {
    private static readonly MS_PER_SECOND = 1000;

    static changesOf(accountId: number, payload: unknown): DepositStatusChange[] {
        return DepositWsPayloadReader.entriesOf(payload)
            .filter((update) => update.type === DEPOSIT_TYPE)
            .map((update) => DepositWsPayloadReader.entryOf(update.data))
            .filter((data) => typeof data.id === "number")
            .map((data) => DepositWsPayloadReader.changeOf(accountId, data));
    }

    static failuresOf(payload: unknown): DepositFailureNotice[] {
        return DepositWsPayloadReader.entriesOf(payload).map((failure) => {
            const data = DepositWsPayloadReader.entryOf(DepositWsPayloadReader.entryOf(failure.response).data);
            return {
                itemId: DepositWsPayloadReader.numberOf(data.item_id),
                errorKey: DepositWsPayloadReader.textOf(data.error_key),
                message: DepositWsPayloadReader.textOf(data.message),
            };
        });
    }

    private static entriesOf(payload: unknown): Entry[] {
        const list = Array.isArray(payload) ? payload : [payload];
        return list.map((entry) => DepositWsPayloadReader.entryOf(entry));
    }

    private static entryOf(value: unknown): Entry {
        return typeof value === "object" && value !== null ? (value as Entry) : {};
    }

    private static changeOf(accountId: number, data: Entry): DepositStatusChange {
        return {
            accountId,
            depositId: Number(data.id),
            status: DepositWsPayloadReader.numberOf(data.status),
            statusMessage: DepositWsPayloadReader.textOf(data.status_message),
            coinValue: DepositWsPayloadReader.numberOf(data.total_value),
            recommendedCents: CsgRecommendedPrice.centsOf(data.suggested_price),
            ...DepositWsPayloadReader.itemOf(DepositWsPayloadReader.entryOf(data.item)),
            reversalWindowEndsAt: DepositWsPayloadReader.reversalEndOf(DepositWsPayloadReader.entryOf(data.metadata)),
            reportedAt: DepositWsPayloadReader.timeOf(data.updated_at),
            raw: data,
        };
    }

    private static timeOf(value: unknown): number | undefined {
        const text = DepositWsPayloadReader.textOf(value);
        return text === undefined ? undefined : CsgTime.millisecondsOf(text);
    }

    private static itemOf(item: Entry): Pick<DepositStatusChange, "assetId" | "marketName"> {
        const assetId = DepositWsPayloadReader.numberOf(item.asset_id);
        return {
            assetId: assetId === undefined ? undefined : String(assetId),
            marketName: DepositWsPayloadReader.textOf(item.market_name),
        };
    }

    private static reversalEndOf(metadata: Entry): number | undefined {
        const endsAtSeconds = DepositWsPayloadReader.numberOf(metadata.trade_protection_end_at);
        return endsAtSeconds === undefined ? undefined : endsAtSeconds * DepositWsPayloadReader.MS_PER_SECOND;
    }

    private static numberOf(value: unknown): number | undefined {
        return typeof value === "number" ? value : undefined;
    }

    private static textOf(value: unknown): string | undefined {
        return typeof value === "string" ? value : undefined;
    }
}
