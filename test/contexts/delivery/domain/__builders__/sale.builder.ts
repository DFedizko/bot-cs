import { Sale, type SaleProps } from "@/contexts/delivery/domain/sale-offer/sale";
import { CS_APP_ID } from "@/contexts/shared-kernel/domain/cs-app-id";
import { ACCOUNT_ID, ASSET_ID, MARKET_NAME } from "./delivery.builder";

export const DEPOSIT_ID = 41250987;
export const BUYER_ACCOUNT_ID = 123456789;
export const BUYER_STEAM_ID = "76561198083722517";
export const STRANGER_STEAM_ID = "76561198947920049";
export const TRADE_TOKEN = "AbC-dE_12";
export const BUYER_TRADE_URL = `https://steamcommunity.com/tradeoffer/new/?partner=${BUYER_ACCOUNT_ID}&token=${TRADE_TOKEN}`;
export const STRANGER_TRADE_URL = `https://steamcommunity.com/tradeoffer/new/?partner=987654321&token=${TRADE_TOKEN}`;
export const DEADLINE = "2025-02-24T21:30:00.000Z";
export const BEFORE_DEADLINE_MS = Date.parse(DEADLINE) - 60_000;

export const saleProps = (overrides: Partial<SaleProps> = {}): SaleProps => ({
    accountId: ACCOUNT_ID,
    depositId: DEPOSIT_ID,
    assetId: ASSET_ID,
    appId: CS_APP_ID,
    marketHashName: MARKET_NAME,
    buyerSteamId: BUYER_STEAM_ID,
    tradeUrl: BUYER_TRADE_URL,
    deadline: DEADLINE,
    ...overrides,
});

export const sale = (overrides: Partial<SaleProps> = {}): Sale => Sale.create(saleProps(overrides));
