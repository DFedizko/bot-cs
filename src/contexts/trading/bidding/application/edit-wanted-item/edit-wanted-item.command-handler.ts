import type { CommandHandler } from "@/packages/building-blocks/command-handler";
import { EditWantedItemCommand } from "./edit-wanted-item.command";
import type { WantedItemRepository } from "../wanted-item.repository";
import type { WantedItem } from "../../domain/wanted-item/wanted-item";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";
import { AccountId } from "@/contexts/shared-kernel/domain/account-id";
import type { UserCurrencyConverter } from "../user-currency.converter";
import { WantedItemNotFoundError } from "../../domain/wanted-item/errors/wanted-item-not-found.error";

export class EditWantedItemCommandHandler implements CommandHandler<EditWantedItemCommand> {
    constructor(
        private readonly wantedItemRepo: WantedItemRepository.FindByName & WantedItemRepository.Save,
        private readonly converter: UserCurrencyConverter,
    ) {}

    subscribedTo(): string {
        return EditWantedItemCommand.COMMAND_NAME;
    }

    async handle({ accountId, itemName, maxFor }: EditWantedItemCommand): Promise<void> {
        const wantedItem = await this.findWantedItem(new AccountId(accountId), new MarketHashName(itemName));
        wantedItem.edit({ maxFor: maxFor && this.converter.readMaxFor(maxFor) });
        await this.wantedItemRepo.save(wantedItem);
    }

    private async findWantedItem(accountId: AccountId, itemName: MarketHashName): Promise<WantedItem> {
        const wantedItem = await this.wantedItemRepo.findByName(accountId, itemName);
        if (!wantedItem) throw new WantedItemNotFoundError(accountId.getValue(), itemName.getValue());
        return wantedItem;
    }
}
