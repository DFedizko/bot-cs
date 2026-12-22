import { Search, X } from "lucide-react";
import type { KeyboardEvent, RefObject } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/shared/ui/components/input-group";

type WantedItemsTextFilterProps = {
    inputRef: RefObject<HTMLInputElement | null>;
    value: string;
    onValueChange: (text: string) => void;
    onClear: () => void;
};

const FILTER_LABEL = "Filter my items";
const CLEAR_KEY = "Escape";
const MAX_TEXT_LENGTH = 128;

export function WantedItemsTextFilter({ inputRef, value, onValueChange, onClear }: WantedItemsTextFilterProps) {
    const clearWithKey = (event: KeyboardEvent) => {
        if (event.key === CLEAR_KEY && !event.nativeEvent.isComposing) onClear();
    };
    return (
        <InputGroup className="basis-full sm:max-w-64 sm:min-w-44 sm:flex-1 sm:basis-0">
            <InputGroupAddon>
                <Search aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
                ref={inputRef}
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
                    <InputGroupButton size="icon-xs" aria-label="Clear the text" onClick={onClear}>
                        <X aria-hidden />
                    </InputGroupButton>
                </InputGroupAddon>
            )}
        </InputGroup>
    );
}
