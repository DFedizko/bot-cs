import { FIRST_PAGE, DEFAULT_PAGE_SIZE } from "@/packages/building-blocks/pagination";
import { Rarity } from "@/contexts/shared-kernel/domain/rarity";
import type { CatalogDetailsDto } from "../../application/list-trade-records/catalog-details.gateway";
import type { ListTradeRecordsResponse } from "../../application/list-trade-records/list-trade-records.response";
import { TRADE_RECORD_EXAMPLE } from "./trade-record.example";

export const TRADE_RECORD_CATALOG_EXAMPLE = {
    imageUrl:
        "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGIGz3UqlXOLrxM-vMGmW8VNxu5Dx60noTyL8jsHf_DNk4uL5V7FhNOKSA2iUxPx4j-xsSyCmmFN062zQmI2tJSjDZgQiCMRwQLMDshPsxtDmPuriswbaiNlHmSv4jXgd8G81tMBKhPbN",
    rarity: Rarity.MIL_SPEC_GRADE,
} as const satisfies CatalogDetailsDto;

export const TRADE_RECORDS_PAGE = {
    items: [{ ...TRADE_RECORD_EXAMPLE, catalog: TRADE_RECORD_CATALOG_EXAMPLE }],
    page: FIRST_PAGE,
    pageSize: DEFAULT_PAGE_SIZE,
    total: 1,
} satisfies ListTradeRecordsResponse;
