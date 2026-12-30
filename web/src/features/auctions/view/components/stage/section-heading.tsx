type SectionHeadingProps = { title: string; note?: string };

export function SectionHeading({ title, note }: SectionHeadingProps) {
    return (
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-field-label text-ink">{title}</h2>
            {note && <p className="text-helper text-muted">{note}</p>}
        </header>
    );
}
