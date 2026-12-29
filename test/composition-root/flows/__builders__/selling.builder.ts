import { STEAM_OFFER_STATE } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import { BUYER_STEAM_ID } from "@/contexts/delivery/domain/__builders__/sale.builder";
import { CancelDepositCommand } from "@/contexts/trading/deposit/application/cancel-deposit/cancel-deposit.command";
import { ACCOUNT_ID } from "@/contexts/delivery/domain/__builders__/delivery.builder";
import type { NetworkOffer } from "@/contexts/delivery/external/steam/network/steam-network.fake";
import { DepositItemsCommand } from "@/contexts/trading/deposit/application/deposit-items/deposit-items.command";
import { TRADE_RECORD_REPOSITORY } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { MINUTE, OUR_STEAM_ID, SECOND, type LiveWorld } from "./live-world.builder";
import { LOT_PRICE, skinLot } from "./lots.builder";
import { steamItem } from "./receiving.builder";

export const SOLD_ASSET = "33000000001";
export const AUCTION_PRICE = LOT_PRICE;
export const LISTING_PRICE = 2_000;
const ITEM_ID = 71_000_001;
export type ItemForSale = { itemId: number; assetId: string; marketName: string };
export const SOLD_ITEM: ItemForSale = { itemId: ITEM_ID, assetId: SOLD_ASSET, marketName: skinLot().marketName };

export const ownItem = (world: LiveWorld, { itemId, assetId, marketName }: ItemForSale = SOLD_ITEM): void => {
    world.steam.itemsOf(OUR_STEAM_ID).push(steamItem(skinLot({ marketName }), assetId));
    world.account.own({ itemId, assetId, marketName, valueCents: LOT_PRICE });
};

export const showInInventory = (world: LiveWorld, assetId: string, valueCents = LOT_PRICE, lot = skinLot()): void =>
    world.account.own({ itemId: ITEM_ID, assetId, marketName: lot.marketName, valueCents });

export const listItem = async (world: LiveWorld, coinValue = LISTING_PRICE, itemId = ITEM_ID): Promise<number> => {
    await world.dispatch(new DepositItemsCommand(ACCOUNT_ID, [{ itemId, coinValue }]));
    await world.pass(SECOND);
    return world.market.deposits.salesOf(world.account).at(-1)!.id;
};

export const cancelListing = (world: LiveWorld, id: number): Promise<void> =>
    world.dispatch(new CancelDepositCommand(ACCOUNT_ID, id));

export const sellItem = async (world: LiveWorld): Promise<number> => {
    const id = await listItem(world);
    world.market.deposits.buyerBuys(id, world.buyer);
    return id;
};

export const sentOffers = (world: LiveWorld): NetworkOffer[] => world.steam.sentBy(OUR_STEAM_ID);

export const openOffers = (world: LiveWorld): NetworkOffer[] =>
    sentOffers(world).filter(({ state }) => state === STEAM_OFFER_STATE.ACTIVE);

export const buyerAccepts = (world: LiveWorld, id: number): void => {
    openOffers(world).forEach((offer) => world.steam.accept(offer));
    world.market.deposits.buyerReceives(id);
};

export const offeredAssets = (world: LiveWorld) =>
    sentOffers(world).map(({ to, gives, asks }) => ({ to, gives: gives.map(({ assetid }) => assetid), asks }));

export const rightOffer = (assetId = SOLD_ASSET) => ({ to: BUYER_STEAM_ID, gives: [assetId], asks: [] });

export const saleRecord = async (world: LiveWorld, id: number) =>
    (await world.bot.get(TRADE_RECORD_REPOSITORY).findByDepositId(id))?.toPrimitives();

export const SALE_TIME = 5 * MINUTE;
