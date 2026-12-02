import { describe, expect, it } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import { useCurrencyPreferenceStore } from "@/shared/adapters/store/currency-preference.store";

const STORAGE_KEY = "bot-cs.currency-preference";

const renderStore = () =>
    renderHook(() => ({
        currency: useCurrencyPreferenceStore((state) => state.currency),
        changeCurrency: useCurrencyPreferenceStore((state) => state.changeCurrency),
    }));

const saveRaw = (currency: unknown) =>
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { currency }, version: 0 }));

describe("useCurrencyPreferenceStore", () => {
    it("Should start in coins", () => {
        expect(renderStore().result.current.currency).toBe("COIN");
    });

    it("Should change to the chosen currency", () => {
        const { result } = renderStore();

        act(() => result.current.changeCurrency("EUR"));

        expect(result.current.currency).toBe("EUR");
    });

    it("Should keep the chosen currency in the browser", () => {
        const { result } = renderStore();

        act(() => result.current.changeCurrency("GBP"));

        expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}").state).toEqual({ currency: "GBP" });
    });

    it("Should restore the currency kept in the browser", async () => {
        saveRaw("USD");

        await act(() => useCurrencyPreferenceStore.persist.rehydrate());

        expect(renderStore().result.current.currency).toBe("USD");
    });

    it("Should ignore a kept value that is no currency", async () => {
        saveRaw("BRL");

        await act(() => useCurrencyPreferenceStore.persist.rehydrate());

        expect(renderStore().result.current.currency).toBe("COIN");
    });
});
