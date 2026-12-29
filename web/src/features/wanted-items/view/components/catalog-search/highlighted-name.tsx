import { splitHighlights } from "../../../model/split-highlights";

type HighlightedNameProps = { name: string; query: string };

export function HighlightedName({ name, query }: HighlightedNameProps) {
    return (
        <span className="text-body font-medium text-ink max-md:line-clamp-2 max-md:wrap-break-word md:truncate">
            {splitHighlights(name, query).map(({ text, match }, index) =>
                match ? (
                    <mark key={index} className="rounded-sm bg-accent/25 text-ink">
                        {text}
                    </mark>
                ) : (
                    text
                ),
            )}
        </span>
    );
}
