import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import type { ActiveDepositDTO, ActiveDepositsGateway } from "../../application/active-deposits.gateway";
import type { CsgDepositHttp } from "../http/csgoempire/csg-deposit.http";
import type { ActiveDeposit } from "../http/csgoempire/get-active-trades";
import { CsgErrorClassifier } from "./csg-error.classifier";

const LIST_DEPOSITS = "list the active deposits";
const MS_IN_SECOND = 1000;
const DATE_TIME_GAP = " ";
const ISO_GAP = "T";
const UTC = "Z";

export class ActiveDepositsGatewayCsgAdapter implements ActiveDepositsGateway {
    constructor(private readonly http: CsgDepositHttp) {}

    async listActive(): Promise<ActiveDepositDTO[]> {
        const { data } = await CsgErrorClassifier.guard(LIST_DEPOSITS, () => this.http.getActiveTrades());
        return data.deposits.map((deposit) => this.mapToDto(deposit));
    }

    private mapToDto(deposit: ActiveDeposit): ActiveDepositDTO {
        return {
            depositId: deposit.id,
            itemId: deposit.item_id,
            assetId: String(deposit.item.asset_id),
            appId: deposit.item.app_id ?? CS_APP_ID,
            marketHashName: deposit.item.market_name,
            coinValue: deposit.total_value,
            status: deposit.status,
            statusMessage: deposit.status_message,
            tradeOfferId: deposit.tradeoffer_id,
            deadline: this.deadlineOf(deposit.metadata.expires_at),
            tradeUrl: deposit.metadata.trade_url,
            buyerSteamId: deposit.metadata.partner?.steam_id,
            reportedAt: this.timeOf(deposit.updated_at),
        };
    }

    private timeOf(reported: string): number | undefined {
        const time = Date.parse(`${reported.replace(DATE_TIME_GAP, ISO_GAP)}${UTC}`);
        return Number.isNaN(time) ? undefined : time;
    }

    private deadlineOf(expiresAt?: number): number | undefined {
        return expiresAt === undefined ? undefined : expiresAt * MS_IN_SECOND;
    }
}
