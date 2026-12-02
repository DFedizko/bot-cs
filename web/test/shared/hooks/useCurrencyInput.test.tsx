import { describe, expect, it, jest } from "bun:test";
import { act, renderHook } from "@testing-library/react";
import type { ChangeEvent, CompositionEvent } from "react";
import { useCurrencyInput } from "@/shared/hooks/useCurrencyInput";
import type { Currency } from "@/shared/model/currency/currency";

type HookProps = { value: number; currency: Currency };

const changeTo = (text: string, isComposing = false) =>
    ({
        target: { value: text },
        currentTarget: { value: text },
        nativeEvent: { isComposing },
    }) as unknown as ChangeEvent<HTMLInputElement>;

const endComposition = (text: string) =>
    ({ currentTarget: { value: text } }) as unknown as CompositionEvent<HTMLInputElement>;

const renderInput = (initial: HookProps) => {
    const onValueChange = jest.fn();
    const rendered = renderHook((props: HookProps) => useCurrencyInput({ ...props, onValueChange }), {
        initialProps: initial,
    });
    return { ...rendered, onValueChange };
};

describe("useCurrencyInput", () => {
    it("Should show the amount filled from the right", () => {
        expect(renderInput({ value: 300, currency: "USD" }).result.current.value).toBe("3.00");
    });

    it("Should show nothing and a zero placeholder when there is no amount", () => {
        const { result } = renderInput({ value: 0, currency: "USD" });

        expect([result.current.value, result.current.placeholder]).toEqual(["", "0.00"]);
    });

    it("Should ask for a numeric keyboard", () => {
        expect(renderInput({ value: 0, currency: "COIN" }).result.current.inputMode).toBe("numeric");
    });

    it("Should give the typed digits as minor units", () => {
        const { result, onValueChange } = renderInput({ value: 30, currency: "USD" });

        act(() => result.current.onChange(changeTo("0.300")));

        expect(onValueChange).toHaveBeenCalledWith(300);
    });

    it("Should give nothing once every digit is erased", () => {
        const { result, onValueChange } = renderInput({ value: 3, currency: "USD" });

        act(() => result.current.onChange(changeTo("")));

        expect(onValueChange).toHaveBeenCalledWith(0);
    });

    it("Should show a new amount given from outside", () => {
        const { result, rerender } = renderInput({ value: 300, currency: "USD" });

        rerender({ value: 123456, currency: "USD" });

        expect(result.current.value).toBe("1,234.56");
    });

    it("Should keep the same minor units when the currency changes", () => {
        const { result, rerender, onValueChange } = renderInput({ value: 1250, currency: "USD" });

        rerender({ value: 1250, currency: "GBP" });

        expect(result.current.value).toBe("12.50");
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it("Should leave the text alone while a composition is going on", () => {
        const { result, onValueChange } = renderInput({ value: 300, currency: "USD" });

        act(() => result.current.onCompositionStart());
        act(() => result.current.onChange(changeTo("3.00５", true)));

        expect(result.current.value).toBe("3.00５");
        expect(onValueChange).not.toHaveBeenCalled();
    });

    it("Should read the composed text once the composition ends", () => {
        const { result, onValueChange } = renderInput({ value: 300, currency: "USD" });
        act(() => result.current.onCompositionStart());
        act(() => result.current.onChange(changeTo("3.005", true)));

        act(() => result.current.onCompositionEnd(endComposition("3.005")));

        expect(onValueChange).toHaveBeenCalledWith(3005);
        expect(result.current.value).toBe("3.00");
    });
});
