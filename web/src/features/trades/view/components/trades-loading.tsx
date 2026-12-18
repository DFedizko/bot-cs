import { Skeleton } from "@/shared/ui/components/skeleton";

type TradesLoadingProps = { count: number };

export function TradesLoading({ count }: TradesLoadingProps) {
    return (
        <ul aria-busy aria-label="Loading trades" className="flex flex-col gap-2">
            {Array.from({ length: count }, (_, index) => (
                <li key={index}>
                    <Skeleton className="h-12 rounded-md" />
                </li>
            ))}
        </ul>
    );
}
