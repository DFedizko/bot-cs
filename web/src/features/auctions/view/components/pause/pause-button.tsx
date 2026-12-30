import { Pause, Play } from "lucide-react";
import { useRef } from "react";
import type { KeyboardEvent, MouseEvent } from "react";
import { Button } from "@/shared/ui/components/button";
import type { PauseControl } from "../../../model/pause/pause-control";

type PauseButtonProps = { control: PauseControl; reasonId: string | undefined };

const ENTER = "Enter";
const SAME_PRESS_MS = 400;

const ignoreHeldKey = (event: KeyboardEvent) => {
    if (event.repeat && event.key === ENTER) event.preventDefault();
};

export function PauseButton({ control, reasonId }: PauseButtonProps) {
    const { pause, isChanging, isBotLost, change } = control;
    const Icon = pause?.paused ? Play : Pause;
    const lastPressAt = useRef(-SAME_PRESS_MS);
    const changeOncePerPress = ({ timeStamp, detail }: MouseEvent) => {
        const isSamePress = detail > 1 || timeStamp - lastPressAt.current < SAME_PRESS_MS;
        lastPressAt.current = timeStamp;
        if (!isSamePress) change();
    };
    return (
        <Button
            variant="secondary"
            disabled={!pause || isChanging || isBotLost}
            focusableWhenDisabled
            aria-busy={isChanging}
            aria-describedby={reasonId}
            onKeyDown={ignoreHeldKey}
            onClick={changeOncePerPress}
            className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-md:ml-2 max-md:px-3"
        >
            <Icon aria-hidden />
            <span>
                {pause?.paused ? "Resume" : "Pause"}
                <span className="max-md:sr-only"> bidding</span>
            </span>
        </Button>
    );
}
