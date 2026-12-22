import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import { DELETED_ITEM_CONTROLLER } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { EndParticipationsCommand } from "@/contexts/trading/bidding/application/end-auction-participation/end-participations.command";
import { ParticipationEnding } from "@/contexts/trading/bidding/domain/auction-participation/participation-ending";
import type { DeletedItem } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/deleted-item";

const DELETED_ITEM = "deleted_item";
const DELETED_IDS = [91997374, 92044606, 92019018];
const [SINGLE_ID] = DELETED_IDS;
const PAYLOADS: { sent: DeletedItem; auctionIds: number[] }[] = [
    { sent: DELETED_IDS, auctionIds: DELETED_IDS },
    { sent: SINGLE_ID, auctionIds: [SINGLE_ID] },
];

const receive = (sent: DeletedItem): void => {
    const onSpy = jest.spyOn(container.get(CSG_WS_CLIENT), "on");
    container.get(DELETED_ITEM_CONTROLLER);
    const [, onDeletedItem] = onSpy.mock.calls.find(([event]) => event === DELETED_ITEM) ?? [];
    onDeletedItem?.(sent);
};

let container: Container;

describe("DeletedItemWsController", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it.each(PAYLOADS)("Should close the auctions of the items csgoempire deleted: $sent", ({ sent, auctionIds }) => {
        const dispatchSpy = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();

        receive(sent);

        expect(dispatchSpy.mock.calls).toEqual([
            [new EndParticipationsCommand(auctionIds, ParticipationEnding.CLOSED)],
        ]);
    });
});
