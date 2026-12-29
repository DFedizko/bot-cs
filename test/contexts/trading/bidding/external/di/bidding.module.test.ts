import type { Container } from "inversify";
import { biddingContainer } from "./__builders__/bidding-container.builder";
import { fakeExternals } from "@/__builders__/externals.builder";
import {
    ACCOUNT_REPOSITORY,
    ACTIVE_TRADES_GATEWAY,
    ADD_WANTED_ITEM_HANDLER,
    ANNOUNCE_PAUSE_HANDLER,
    TOGGLE_BIDDING_HANDLER,
    AUCTION_PARTICIPATION_REPO,
    AUCTION_UPDATE_CONTROLLER,
    CSGOEMPIRE_AUCTION_HTTP,
    CSGOEMPIRE_TRADE_HTTP,
    EDIT_WANTED_ITEM_HANDLER,
    EVALUATE_ITEM_HANDLER,
    END_PARTICIPATIONS_HANDLER,
    SWEEP_PARTICIPATIONS_HANDLER,
    RESUME_PARTICIPATIONS_HANDLER,
    NEW_ITEM_CONTROLLER,
    ON_APPROVED_IN_AUCTION,
    ON_APPROVED_OFF_AUCTION,
    ON_BID_PLACED,
    ON_OUTBID_MISSED,
    ON_ITEM_WITHDRAWN,
    ON_OUTBID,
    PLACE_BID_HANDLER,
    REMOVE_WANTED_ITEM_HANDLER,
    SYNC_ACCOUNT_HANDLER,
    RESYNC_ACCOUNT_HANDLER,
    SETTLE_RESERVATION_HANDLER,
    TOGGLE_WANTED_ITEM_HANDLER,
    TRACK_AUCTION_HANDLER,
    WANTED_ITEM_REPOSITORY,
    WANTED_ITEM_CACHE,
    WANTED_ITEM_REPO_DAO_IMPL,
    WANTED_ITEM_DAO,
    WITHDRAW_ITEM_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import type { WantedItemRepository } from "@/contexts/trading/bidding/application/wanted-item.repository";
import { COMMAND_BUS, COMMAND_HANDLER, EVENT_LISTENER } from "@/packages/external/di/packages.identifiers";
import { CsgoempireAuctionHttpAdapter } from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-auction.http.adapter";
import { CsgoempireTradeHttpAdapter } from "@/contexts/trading/bidding/external/http/csgoempire/csgoempire-trade.http.adapter";
import { ActiveTradesGatewayCsgAdapter } from "@/contexts/trading/bidding/infrastructure/gateways/active-trades.gateway.csg-adapter";
import { AccountRepositoryInMemory } from "@/contexts/trading/bidding/infrastructure/repositories/account.repository.in-memory";
import { WantedItemRepositoryCached } from "@/contexts/trading/bidding/infrastructure/repositories/wanted-item.repository.cached";
import { WantedItemRepositoryDaoImpl } from "@/contexts/trading/bidding/infrastructure/repositories/wanted-item.repository.dao-impl";
import { WantedItemDaoDrizzle } from "@/contexts/trading/bidding/external/daos/wanted-item.dao.drizzle";
import { EvaluateItemCommandHandler } from "@/contexts/trading/bidding/application/evaluate-item/evaluate-item.command-handler";
import { ResynchronizeAccountCommandHandler } from "@/contexts/trading/bidding/application/synchronize-account/resynchronize-account.command-handler";
import { SettleReservationCommandHandler } from "@/contexts/trading/bidding/application/settle-reservation/settle-reservation.command-handler";
import { SynchronizeAccountCommandHandler } from "@/contexts/trading/bidding/application/synchronize-account/synchronize-account.command-handler";
import { NewItemWsController } from "@/contexts/trading/bidding/infrastructure/controllers/new-item.ws-controller";
import { AuctionParticipationRepositoryCached } from "@/contexts/trading/bidding/infrastructure/repositories/auction-participation.repository.cached";
import { AddWantedItemCommandHandler } from "@/contexts/trading/bidding/application/add-wanted-item/add-wanted-item.command-handler";
import { EditWantedItemCommandHandler } from "@/contexts/trading/bidding/application/edit-wanted-item/edit-wanted-item.command-handler";
import { RemoveWantedItemCommandHandler } from "@/contexts/trading/bidding/application/remove-wanted-item/remove-wanted-item.command-handler";
import { ToggleWantedItemCommandHandler } from "@/contexts/trading/bidding/application/toggle-wanted-item/toggle-wanted-item.command-handler";
import { PlaceBidCommandHandler } from "@/contexts/trading/bidding/application/place-bid/place-bid.command-handler";
import { WithdrawItemCommandHandler } from "@/contexts/trading/bidding/application/withdraw-item/withdraw-item.command-handler";
import { EndParticipationsCommandHandler } from "@/contexts/trading/bidding/application/end-auction-participation/end-participations.command-handler";
import { ResumeParticipationsCommandHandler } from "@/contexts/trading/bidding/application/resume-participations/resume-participations.command-handler";
import { SweepParticipationsCommandHandler } from "@/contexts/trading/bidding/application/end-auction-participation/sweep-participations.command-handler";
import { TrackAuctionUpdateCommandHandler } from "@/contexts/trading/bidding/application/track-auction-update/track-auction-update.command-handler";
import { AnnouncePauseCommandHandler } from "@/contexts/trading/bidding/application/announce-pause/announce-pause.command-handler";
import { ToggleBiddingCommandHandler } from "@/contexts/trading/bidding/application/toggle-bidding/toggle-bidding.command-handler";
import { OnItemApprovedInAuctionPlaceBid } from "@/contexts/trading/bidding/application/place-bid/on-item-approved-in-auction-place-bid";
import { OnItemApprovedOffAuctionWithdraw } from "@/contexts/trading/bidding/application/withdraw-item/on-item-approved-off-auction-withdraw";
import { OnOutbidCounterBid } from "@/contexts/trading/bidding/application/place-bid/on-outbid-counter-bid";
import { AuctionUpdateWsController } from "@/contexts/trading/bidding/infrastructure/controllers/auction-update.ws-controller";
import { evaluateItemCommand } from "../../application/evaluate-item/__mocks__/evaluate-item.command.mock";

const ENVIRONMENTS: ("development" | "production")[] = ["development", "production"];
const COMMAND_HANDLERS = [
    { identifier: EVALUATE_ITEM_HANDLER, implementation: EvaluateItemCommandHandler },
    { identifier: ADD_WANTED_ITEM_HANDLER, implementation: AddWantedItemCommandHandler },
    { identifier: EDIT_WANTED_ITEM_HANDLER, implementation: EditWantedItemCommandHandler },
    { identifier: REMOVE_WANTED_ITEM_HANDLER, implementation: RemoveWantedItemCommandHandler },
    { identifier: TOGGLE_WANTED_ITEM_HANDLER, implementation: ToggleWantedItemCommandHandler },
    { identifier: PLACE_BID_HANDLER, implementation: PlaceBidCommandHandler },
    { identifier: WITHDRAW_ITEM_HANDLER, implementation: WithdrawItemCommandHandler },
    { identifier: SYNC_ACCOUNT_HANDLER, implementation: SynchronizeAccountCommandHandler },
    { identifier: RESYNC_ACCOUNT_HANDLER, implementation: ResynchronizeAccountCommandHandler },
    { identifier: SETTLE_RESERVATION_HANDLER, implementation: SettleReservationCommandHandler },
    { identifier: END_PARTICIPATIONS_HANDLER, implementation: EndParticipationsCommandHandler },
    { identifier: SWEEP_PARTICIPATIONS_HANDLER, implementation: SweepParticipationsCommandHandler },
    { identifier: TOGGLE_BIDDING_HANDLER, implementation: ToggleBiddingCommandHandler },
    { identifier: ANNOUNCE_PAUSE_HANDLER, implementation: AnnouncePauseCommandHandler },
    { identifier: TRACK_AUCTION_HANDLER, implementation: TrackAuctionUpdateCommandHandler },
    { identifier: RESUME_PARTICIPATIONS_HANDLER, implementation: ResumeParticipationsCommandHandler },
];
const EVENT_LISTENERS = [
    { identifier: ON_APPROVED_IN_AUCTION, implementation: OnItemApprovedInAuctionPlaceBid },
    { identifier: ON_APPROVED_OFF_AUCTION, implementation: OnItemApprovedOffAuctionWithdraw },
    { identifier: ON_OUTBID, implementation: OnOutbidCounterBid },
];
let container: Container;

describe.each(ENVIRONMENTS)("BiddingModule in %s", (nodeEnv) => {
    beforeEach(() => {
        container = biddingContainer(nodeEnv);
    });

    it("Should bind the csgoempire auction http adapter", () => {
        const auctionHttp = container.get(CSGOEMPIRE_AUCTION_HTTP);

        expect(auctionHttp).toBeInstanceOf(CsgoempireAuctionHttpAdapter);
    });

    it("Should bind the csgoempire trade http adapter", () => {
        const tradeHttp = container.get(CSGOEMPIRE_TRADE_HTTP);

        expect(tradeHttp).toBeInstanceOf(CsgoempireTradeHttpAdapter);
    });

    it("Should bind the csgoempire active trades gateway", () => {
        const activeTradesGateway = container.get(ACTIVE_TRADES_GATEWAY);

        expect(activeTradesGateway).toBeInstanceOf(ActiveTradesGatewayCsgAdapter);
    });

    it("Should bind the in-memory account repository", () => {
        const accountRepository = container.get(ACCOUNT_REPOSITORY);

        expect(accountRepository).toBeInstanceOf(AccountRepositoryInMemory);
    });

    it("Should bind the wanted item repository that caches the database", () => {
        const wantedItemRepository = container.get(WANTED_ITEM_REPOSITORY);

        expect(wantedItemRepository).toBeInstanceOf(WantedItemRepositoryCached);
    });

    it("Should share the cached wanted item repository", () => {
        const cache: WantedItemRepository = container.get(WANTED_ITEM_CACHE);

        expect(container.get(WANTED_ITEM_REPOSITORY)).toBe(cache);
    });

    it("Should bind the persisted wanted item repository", () => {
        const wantedItemRepository = container.get(WANTED_ITEM_REPO_DAO_IMPL);

        expect(wantedItemRepository).toBeInstanceOf(WantedItemRepositoryDaoImpl);
    });

    it("Should bind the drizzle wanted item dao", () => {
        const dao = container.get(WANTED_ITEM_DAO);

        expect(dao).toBeInstanceOf(WantedItemDaoDrizzle);
    });

    it("Should bind the cached auction participation repository", () => {
        const repository = container.get(AUCTION_PARTICIPATION_REPO);

        expect(repository).toBeInstanceOf(AuctionParticipationRepositoryCached);
    });

    it.each(COMMAND_HANDLERS)("Should bind the $implementation.name", async ({ identifier, implementation }) => {
        const handler = await fakeExternals(container).getAsync(identifier);

        expect(handler).toBeInstanceOf(implementation);
    });

    it("Should bind the bidding command handlers", async () => {
        const handlers = await fakeExternals(container).getAllAsync(COMMAND_HANDLER);

        expect(handlers).toEqual(COMMAND_HANDLERS.map(({ implementation }) => expect.any(implementation)));
    });

    it("Should register the handler instance bound to its own identifier", async () => {
        const handlers = await fakeExternals(container).getAllAsync(COMMAND_HANDLER);

        expect(handlers).toContain(await container.getAsync(PLACE_BID_HANDLER));
    });

    it.each(EVENT_LISTENERS)("Should bind the $implementation.name", async ({ identifier, implementation }) => {
        const listener = await fakeExternals(container).getAsync(identifier);

        expect(listener).toBeInstanceOf(implementation);
    });

    it("Should subscribe the bidding event listeners to the core event bus", async () => {
        const listeners = await fakeExternals(container).getAllAsync(EVENT_LISTENER);

        expect(listeners).toEqual([
            await container.getAsync(ON_APPROVED_IN_AUCTION),
            await container.getAsync(ON_OUTBID),
            await container.getAsync(ON_APPROVED_OFF_AUCTION),
            await container.getAsync(ON_BID_PLACED),
            await container.getAsync(ON_ITEM_WITHDRAWN),
            await container.getAsync(ON_OUTBID_MISSED),
        ]);
    });

    it("Should register the bidding command handlers on the command bus", async () => {
        const commandBus = await fakeExternals(container).getAsync(COMMAND_BUS);

        await expect(commandBus.dispatch(evaluateItemCommand())).resolves.toBeUndefined();
    });

    it("Should bind the new item controller to the ws client", async () => {
        const controller = await fakeExternals(container).getAsync(NEW_ITEM_CONTROLLER);

        expect(controller).toBeInstanceOf(NewItemWsController);
    });

    it("Should bind the auction update controller to the ws client", async () => {
        const controller = await fakeExternals(container).getAsync(AUCTION_UPDATE_CONTROLLER);

        expect(controller).toBeInstanceOf(AuctionUpdateWsController);
    });
});
