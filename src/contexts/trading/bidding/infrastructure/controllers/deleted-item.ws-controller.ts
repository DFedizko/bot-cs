import type { CsgWsClient } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.ws-client";
import type { DeletedItem } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/deleted-item";
import type { CommandDispatcher } from "@/packages/infrastructure/command-bus/command-dispatcher";
import { EndParticipationsCommand } from "../../application/end-auction-participation/end-participations.command";
import { ParticipationEnding } from "../../domain/auction-participation/participation-ending";

export class DeletedItemWsController {
    constructor(
        csgWsClient: CsgWsClient,
        private readonly dispatcher: CommandDispatcher,
    ) {
        csgWsClient.on("deleted_item", (deleted: DeletedItem) => this.close([deleted].flat()));
    }

    private close(auctionIds: number[]): void {
        const command = new EndParticipationsCommand(auctionIds, ParticipationEnding.CLOSED);
        void this.dispatcher.dispatch(command, { deletedItems: auctionIds.length });
    }
}
