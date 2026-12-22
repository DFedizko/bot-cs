import { LOGGER, STOPWATCH } from "@/packages/external/di/packages.identifiers";
import type { Logger } from "@/packages/application/logger";
import type { Stopwatch } from "@/packages/application/stopwatch";
import type { AuctionJournal } from "../../application/auction-journal";
import { AuctionGatewayLoggingDecorator } from "../../infrastructure/gateways/auction.gateway.logging-decorator";
import { ContainerModule } from "inversify";
import type { CsgoempireAuctionHttp } from "../../infrastructure/http/csgoempire/csgoempire-auction.http";
import type { CsgoempireTradeHttp } from "../../infrastructure/http/csgoempire/csgoempire-trade.http";
import { AuctionGatewayCsgoempireAdapter } from "../../infrastructure/gateways/auction.gateway.csgoempire-adapter";
import { WithdrawalGatewayCsgAdapter } from "../../infrastructure/gateways/withdrawal.gateway.csg-adapter";
import {
    AUCTION_GATEWAY,
    AUCTION_JOURNAL,
    CSGOEMPIRE_AUCTION_HTTP,
    CSGOEMPIRE_TRADE_HTTP,
    WITHDRAWAL_GATEWAY,
} from "./bidding.identifiers";

export class BiddingProdModule extends ContainerModule {
    constructor() {
        super(({ bind }) => {
            bind(AUCTION_GATEWAY)
                .toResolvedValue(
                    (http: CsgoempireAuctionHttp, logger: Logger, stopwatch: Stopwatch, journal: AuctionJournal) =>
                        new AuctionGatewayLoggingDecorator(
                            new AuctionGatewayCsgoempireAdapter(http),
                            logger,
                            stopwatch,
                            journal,
                        ),
                    [CSGOEMPIRE_AUCTION_HTTP, LOGGER, STOPWATCH, AUCTION_JOURNAL],
                )
                .inSingletonScope();
            bind(WITHDRAWAL_GATEWAY)
                .toResolvedValue(
                    (http: CsgoempireTradeHttp) => new WithdrawalGatewayCsgAdapter(http),
                    [CSGOEMPIRE_TRADE_HTTP],
                )
                .inSingletonScope();
        });
    }
}
