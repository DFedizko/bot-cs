import { ContainerModule } from "inversify";
import type { CsgDepositHttp } from "../../infrastructure/http/csgoempire/csg-deposit.http";
import { DepositActionsGatewayCsgAdapter } from "../../infrastructure/gateways/deposit-actions.gateway.csg-adapter";
import { CSG_DEPOSIT_HTTP, DEPOSIT_ACTIONS_GATEWAY } from "./deposit.identifiers";

export class DepositProdModule extends ContainerModule {
    constructor() {
        super(({ bind }) => {
            bind(DEPOSIT_ACTIONS_GATEWAY)
                .toResolvedValue(
                    (http: CsgDepositHttp) => new DepositActionsGatewayCsgAdapter(http),
                    [CSG_DEPOSIT_HTTP],
                )
                .inSingletonScope();
        });
    }
}
