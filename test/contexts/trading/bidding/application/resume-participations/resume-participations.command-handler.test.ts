import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { logged } from "@/__builders__/logged.builder";
import { EVENT_BUS } from "@/packages/external/di/packages.identifiers";
import { START_OF_TEST_MS } from "@/packages/external/clock/clock.fake-adapter";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { ResumeParticipationsCommand } from "@/contexts/trading/bidding/application/resume-participations/resume-participations.command";
import { OutbidEvent } from "@/contexts/trading/bidding/application/track-auction-update/outbid.event";
import type { AuctionDTO } from "@/contexts/trading/bidding/application/place-bid/auction.gateway";
import { Account } from "@/contexts/trading/bidding/domain/account/account";
import { AuctionId } from "@/contexts/trading/bidding/domain/auction-participation/auction-id";
import {
    ACCOUNT_REPOSITORY,
    AUCTION_GATEWAY,
    AUCTION_JOURNAL,
    AUCTION_PARTICIPATION_REPO,
    RESUME_PARTICIPATIONS_HANDLER,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import {
    buildParticipation,
    PARTICIPATION_ENDS_AT,
} from "../../domain/auction-participation/__builders__/participation.builder";

const ACCOUNT_ID = 1;
const RIVAL_ID = 777;
const AUCTION_ID = 11204;
const HIGHEST_BID = 250;
const EXTENDED_TO = PARTICIPATION_ENDS_AT + 10_000;
const ALREADY_ENDED = START_OF_TEST_MS - 1;

const activeAuction = (bidderId: number): AuctionDTO => ({
    id: AUCTION_ID,
    itemName: "A resumed item",
    highestBid: HIGHEST_BID,
    bidderId,
    numberOfBids: 2,
    aboveRecommendedPercentage: "0",
    endsAt: new Date(EXTENDED_TO),
});
const activeOnCsg = (auctions: AuctionDTO[]) =>
    jest.spyOn(container.get(AUCTION_GATEWAY), "getActiveAuctions").mockResolvedValue(auctions);
const participate = (endsAt = PARTICIPATION_ENDS_AT) =>
    container.get(AUCTION_PARTICIPATION_REPO).save(buildParticipation({ auctionId: AUCTION_ID, endsAt }));
const resume = async () => {
    const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish").mockResolvedValue();
    await container.get(RESUME_PARTICIPATIONS_HANDLER).handle(new ResumeParticipationsCommand(ACCOUNT_ID));
    return publishSpy.mock.calls.flatMap(([events]) => events).filter((event) => event instanceof OutbidEvent);
};
const participation = () => container.get(AUCTION_PARTICIPATION_REPO).findByAuctionId(new AuctionId(AUCTION_ID));

let container: Container;
let account: Account;

describe("ResumeParticipationsCommandHandler", () => {
    beforeEach(async () => {
        container = testContainer();
        account = Account.sync({ id: ACCOUNT_ID, name: "John Doe", totalAmount: 10_000 });
        await container.get(ACCOUNT_REPOSITORY).save(account);
    });

    it("Should answer a rival who outbid the bot while it was down", async () => {
        activeOnCsg([activeAuction(RIVAL_ID)]);
        await participate();

        const outbids = await resume();

        expect(outbids.map(({ payload }) => payload)).toEqual([
            { auctionId: AUCTION_ID, accountId: ACCOUNT_ID, value: HIGHEST_BID, endsAt: EXTENDED_TO },
        ]);
    });

    it("Should answer the rival before storing the new end, which may fail", async () => {
        activeOnCsg([activeAuction(RIVAL_ID)]);
        await participate();
        const failure = new Error("database is locked");
        jest.spyOn(container.get(AUCTION_PARTICIPATION_REPO), "save").mockRejectedValue(failure);
        const publishSpy = jest.spyOn(container.get(EVENT_BUS), "publish");

        await resume().catch(() => undefined);

        expect(publishSpy).toHaveBeenCalled();
    });

    it("Should not bring back a participation it left while answering", async () => {
        activeOnCsg([activeAuction(RIVAL_ID)]);
        await participate();
        const repository = container.get(AUCTION_PARTICIPATION_REPO);
        jest.spyOn(container.get(EVENT_BUS), "publish").mockImplementation(() =>
            repository.removeByAuctionId(new AuctionId(AUCTION_ID)),
        );

        await container.get(RESUME_PARTICIPATIONS_HANDLER).handle(new ResumeParticipationsCommand(ACCOUNT_ID));

        expect(await participation()).toBeUndefined();
    });

    it("Should only follow an auction the bot still leads, until its new end", async () => {
        activeOnCsg([activeAuction(ACCOUNT_ID)]);
        await participate();

        const outbids = await resume();

        expect([outbids, (await participation())?.toPrimitives().endsAt]).toEqual([[], EXTENDED_TO]);
    });

    it("Should not answer twice when a counter-bid is already on its way", async () => {
        activeOnCsg([activeAuction(RIVAL_ID)]);
        await participate();
        account.reserveFor(AUCTION_ID, HIGHEST_BID + 1);

        expect(await resume()).toEqual([]);
    });

    it("Should end a participation whose auction ended while the bot was down", async () => {
        activeOnCsg([]);
        await participate(ALREADY_ENDED);

        await resume();

        expect(await participation()).toBeUndefined();
    });

    it("Should keep one that has not ended even when csgoempire doesn't list it", async () => {
        activeOnCsg([]);
        await participate();

        await resume();

        expect(await participation()).toBeDefined();
    });

    it("Should follow the resumed auction in the journal and log it", async () => {
        const resumedSpy = jest.spyOn(container.get(AUCTION_JOURNAL), "resumed");
        activeOnCsg([activeAuction(ACCOUNT_ID)]);
        await participate();

        await resume();

        const resumed = { auctionId: AUCTION_ID, accountId: ACCOUNT_ID, maxBid: 10100, endsAt: EXTENDED_TO };
        const highest = { highestBid: HIGHEST_BID, bidderId: ACCOUNT_ID, numberOfBids: 2, itemName: "A resumed item" };
        expect(resumedSpy).toHaveBeenCalledWith({ ...resumed, ...highest });
        expect(logged(container).entriesOf(BIDDING_LOG_EVENTS.PARTICIPATION_RESUMED)[0]?.fields).toEqual({
            depositId: AUCTION_ID,
            accountId: ACCOUNT_ID,
            maxBid: 10100,
            endsAt: EXTENDED_TO,
        });
    });
});
