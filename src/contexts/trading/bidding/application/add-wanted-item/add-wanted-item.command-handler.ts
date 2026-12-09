import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import type { Clock } from "@/packages/application/clock";
import { AddWantedItemCommand } from "./add-wanted-item.command";
import type { WantedItemRepository } from "../wanted-item.repository";
import { WantedItem } from "../../domain/wanted-item/wanted-item";
import { WantedItemAlreadyExistsError } from "../../domain/wanted-item/errors/wanted-item-already-exists.error";
import type { UserCurrencyConverter } from "../user-currency.converter";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";

export class AddWantedItemCommandHandler implements CommandHandler<AddWantedItemCommand> {
    constructor(
        private readonly wantedItemRepo: WantedItemRepository.FindByName & WantedItemRepository.Save,
        private readonly clock: Clock,
        private readonly converter: UserCurrencyConverter,
    ) {}

    subscribedTo(): string {
        return AddWantedItemCommand.COMMAND_NAME;
    }

    async handle({ accountId, itemName, maxFor }: AddWantedItemCommand): Promise<void> {
        const wantedItem = WantedItem.create({
            accountId,
            name: itemName,
            maxFor: this.converter.readMaxFor(maxFor),
            addedAt: this.clock.now(),
        });
        await this.rejectExistingItem(wantedItem);
        await this.wantedItemRepo.save(wantedItem);
    }

    private async rejectExistingItem(wantedItem: WantedItem): Promise<void> {
        const accountId = wantedItem.getAccountId();
        const name = wantedItem.getName();
        const existing = await this.wantedItemRepo.findByName(new AccountId(accountId), new MarketHashName(name));
        if (existing) throw new WantedItemAlreadyExistsError(accountId, name);
    }
}
