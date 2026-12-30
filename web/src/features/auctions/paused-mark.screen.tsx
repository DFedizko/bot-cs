import { usePausedMarkViewModel } from "./view-model/usePausedMarkViewModel";
import { PausedMarkView } from "./view/paused-mark.view";

type PausedMarkScreenProps = { accountId: string };

export function PausedMarkScreen({ accountId }: PausedMarkScreenProps) {
    return <PausedMarkView {...usePausedMarkViewModel(accountId)} />;
}
