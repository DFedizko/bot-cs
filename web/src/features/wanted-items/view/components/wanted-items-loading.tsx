import { Skeleton } from "@/shared/ui/components/skeleton";

type WantedItemsLoadingProps = { count: number };

export function WantedItemsLoading({ count }: WantedItemsLoadingProps) {
    return (
        <ul aria-busy aria-label="Loading wanted items" className="grid grid-cols-cards gap-3">
            {Array.from({ length: count }, (_, index) => (
                <li key={index}>
                    <Skeleton className="h-65 rounded-lg" />
                </li>
            ))}
        </ul>
    );
}
