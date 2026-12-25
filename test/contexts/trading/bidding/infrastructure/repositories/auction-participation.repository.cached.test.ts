import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { AuctionId } from "@/contexts/trading/bidding/domain/auction-participation/auction-id";
import {
    PARTICIPATION_CACHE,
    PARTICIPATION_REPO_DAO_IMPL,
} from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import {
    buildParticipation,
    PARTICIPATION_ENDS_AT,
} from "../../domain/auction-participation/__builders__/participation.builder";

const WRITE_FAILURE = "database is locked";
const LATER_END = PARTICIPATION_ENDS_AT + 10_000;
const ID = new AuctionId(1);

const cache = () => container.get(PARTICIPATION_CACHE);
const persisted = () => container.get(PARTICIPATION_REPO_DAO_IMPL);
const failTo = (method: "save" | "removeByAuctionId") =>
    jest.spyOn(persisted(), method).mockRejectedValue(new Error(WRITE_FAILURE));
const found = async () => (await cache().findByAuctionId(ID))?.toPrimitives();

let container: Container;

describe("AuctionParticipationRepositoryCached", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should serve the participations stored before it loaded", async () => {
        await persisted().save(buildParticipation());

        await cache().load();

        expect(await found()).toEqual(buildParticipation().toPrimitives());
    });

    it("Should find a participation without reading the database", async () => {
        await cache().save(buildParticipation());
        const readSpy = jest.spyOn(persisted(), "findByAuctionId");

        await found();

        expect(readSpy).not.toHaveBeenCalled();
    });

    it("Should store a saved participation, replacing the one of the same auction", async () => {
        await cache().save(buildParticipation());

        await cache().save(buildParticipation({ endsAt: LATER_END }));

        const stored = await persisted().findAll();
        expect(stored.map((participation) => participation.toPrimitives())).toEqual([
            buildParticipation({ endsAt: LATER_END }).toPrimitives(),
        ]);
    });

    it("Should find only the participations of the given account", async () => {
        await cache().save(buildParticipation());
        await cache().save(buildParticipation({ auctionId: 2, accountId: 2 }));

        const participations = await cache().findManyByAccountId(new AccountId(1));

        expect(participations.map((participation) => participation.getId())).toEqual([1]);
    });

    it("Should still remember a participation the database refused, so its auction is not abandoned", async () => {
        failTo("save");

        await cache()
            .save(buildParticipation())
            .catch(() => undefined);

        expect(await found()).toEqual(buildParticipation().toPrimitives());
    });

    it("Should forget a removed participation", async () => {
        await cache().save(buildParticipation());

        await cache().removeByAuctionId(ID);

        expect([await found(), await persisted().findAll()]).toEqual([undefined, []]);
    });

    it("Should keep a participation the database failed to remove, for the next sweep", async () => {
        await cache().save(buildParticipation());
        failTo("removeByAuctionId");

        await cache()
            .removeByAuctionId(ID)
            .catch(() => undefined);

        expect(await found()).toBeDefined();
    });

    it("Should find a held participation without storing it", async () => {
        cache().hold(buildParticipation());

        expect([await found(), await persisted().findAll()]).toEqual([buildParticipation().toPrimitives(), []]);
    });

    it("Should forget a held participation once released", async () => {
        cache().hold(buildParticipation());

        cache().release(ID.getValue());

        expect(await found()).toBeUndefined();
    });

    it("Should keep a participation saved after it was held, even if released", async () => {
        cache().hold(buildParticipation());
        await cache().save(buildParticipation());

        cache().release(ID.getValue());

        expect(await found()).toBeDefined();
    });
});
