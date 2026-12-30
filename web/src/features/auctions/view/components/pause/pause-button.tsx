import { Pause, Play } from "lucide-react";
import type { MouseEvent } from "react";
import { Button } from "@/shared/ui/components/button";
import type { PauseControl } from "../../../model/pause/pause-control";

type PauseButtonProps = { control: PauseControl; reasonId: string | undefined };

const isRepeatedClick = ({ detail }: MouseEvent) => detail > 1;

export function PauseButton({ control, reasonId }: PauseButtonProps) {
    const { pause, isChanging, isBotLost, change } = control;
    const Icon = pause?.paused ? Play : Pause;
    const changeOnFirstClick = (event: MouseEvent) => {
        if (!isRepeatedClick(event)) change();
    };
    return (
        <Button
            variant="secondary"
            disabled={!pause || isChanging || isBotLost}
            focusableWhenDisabled
            aria-busy={isChanging}
            aria-describedby={reasonId}
            onClick={changeOnFirstClick}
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
