import type { DepositDto } from "../../application/list-deposits/list-deposits.response";
import type { InventoryItemDto } from "../../application/list-inventory/list-inventory.response";

export const DEPOSIT_EXAMPLE = {
    accountId: "6528461",
    depositId: "370209840",
    itemId: 4373098250,
    coinValue: 326,
} as const;

export const DEPOSIT_ITEM_EXAMPLE: DepositDto = {
    depositId: Number(DEPOSIT_EXAMPLE.depositId),
    itemId: DEPOSIT_EXAMPLE.itemId,
    marketHashName: "StatTrak™ MP7 | Armor Core (Field-Tested)",
    coinValue: DEPOSIT_EXAMPLE.coinValue,
    status: 3,
    statusMessage: "Sending",
    deadline: "2026-12-03T02:40:59.000Z",
};

export const INVENTORY_ITEM_EXAMPLE: InventoryItemDto = {
    itemId: DEPOSIT_EXAMPLE.itemId,
    assetId: "43610773102",
    marketHashName: DEPOSIT_ITEM_EXAMPLE.marketHashName,
    marketValue: 330,
    wear: 0.37,
    iconUrl:
        "-9a81dlWLwJ2UUGcVs_nsVtzdOEdtWwKGZZLQHTxDZ7I56KU0Zwwo4NUX4oFJZEHLbXH5ApeO4YmlhxYQknCRvCo04DEVlxkKgpot621FA957P3dcjFH7c6Jh4uem_vnDKnUkmld_cBOhuDG_Zi7iQ2w_RU5Z26md4TDewQ-aF7ZrAC6wL-81pK9tZXPy3pr7yl243eLmgv3309_PudPMg",
};

export const DEPOSITS_PAGE_EXAMPLE = { items: [DEPOSIT_ITEM_EXAMPLE], page: 1, pageSize: 20, total: 1 };
export const INVENTORY_PAGE_EXAMPLE = { items: [INVENTORY_ITEM_EXAMPLE], page: 1, pageSize: 20, total: 1 };
