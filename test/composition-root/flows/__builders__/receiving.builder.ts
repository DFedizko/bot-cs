import type { SteamEconItem } from "@/contexts/delivery/infrastructure/steam/steam-trade-offer";
import type { Lot } from "@/contexts/trading/shared/external/csgoempire/market/csg-auctions.fake";
import type { NetworkOffer, OfferDraft } from "@/contexts/delivery/external/steam/network/steam-network.fake";
import { steamEconItem } from "@/contexts/delivery/external/steam/__mocks__/steam-trade-offer.mock";
import { OUR_STEAM_ID, SECOND, type LiveWorld } from "./live-world.builder";

export const ANY_PRICE = 5_000;

export const steamItem = ({ assetId, marketName, commodity }: Lot, assetid = assetId): SteamEconItem =>
    steamEconItem({ assetid, name: marketName, market_hash_name: marketName, commodity });

export const buyNow = async (world: LiveWorld, ...lots: Lot[]): Promise<void> => {
    const names = [...new Set(lots.map(({ marketName }) => marketName))];
    await Promise.all(names.map((name) => world.wants(name, ANY_PRICE)));
    lots.forEach((lot) => world.market.auctions.list({ ...lot, endsAt: null }));
    await world.pass(SECOND);
};

export const sellerOffers = (world: LiveWorld, lot: Lot, draft: Partial<OfferDraft> = {}): NetworkOffer =>
    world.steam.offer({ from: lot.sellerSteamId, to: OUR_STEAM_ID, gives: [steamItem(lot)], ...draft });

export const sellerSends = (world: LiveWorld, lot: Lot, draft: Partial<OfferDraft> = {}): NetworkOffer => {
    world.market.purchases.sellerSends(lot.depositId);
    return sellerOffers(world, lot, draft);
};

export const ourItems = (world: LiveWorld): string[] =>
    world.steam.itemsOf(OUR_STEAM_ID).map(({ market_hash_name }) => market_hash_name);

export const statusOf = async (world: LiveWorld, lot: Lot) => (await world.recordOf(lot.depositId))?.status;
