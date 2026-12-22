import { Search, X } from "lucide-react";
import { useRef } from "react";
import type { KeyboardEvent } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/shared/ui/components/input-group";

type WantedItemsTextFilterProps = { value: string; onValueChange: (text: string) => void; onClear: () => void };

const FILTER_LABEL = "Filter my items";
const CLEAR_KEY = "Escape";
const MAX_TEXT_LENGTH = 128;

export function WantedItemsTextFilter({ value, onValueChange, onClear }: WantedItemsTextFilterProps) {
    const input = useRef<HTMLInputElement>(null);
    const clearWithKey = (event: KeyboardEvent) => {
        if (event.key === CLEAR_KEY && !event.nativeEvent.isComposing) onClear();
    };
    const clearAndFocus = () => {
        onClear();
        input.current?.focus();
    };
    return (
        <InputGroup className="basis-full sm:max-w-64 sm:min-w-44 sm:flex-1 sm:basis-0">
            <InputGroupAddon>
                <Search aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
                ref={input}
                aria-label={FILTER_LABEL}
                placeholder={`${FILTER_LABEL}…`}
                autoComplete="off"
                spellCheck={false}
                maxLength={MAX_TEXT_LENGTH}
                value={value}
                onChange={(event) => onValueChange(event.target.value)}
                onKeyDown={clearWithKey}
            />
            {value !== "" && (
                <InputGroupAddon align="inline-end">
                    <InputGroupButton size="icon-xs" aria-label="Clear the text" onClick={clearAndFocus}>
                        <X aria-hidden />
                    </InputGroupButton>
                </InputGroupAddon>
            )}
        </InputGroup>
    );
}
