import type { ComponentProps } from "react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import type { ChevronProps } from "react-day-picker";
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { buttonVariants } from "@/shared/ui/components/button";

const NAV_BUTTON = "size-8 p-0 select-none aria-disabled:opacity-50";

function CalendarChevron({ className, orientation }: ChevronProps) {
    if (orientation === "left") return <ChevronLeftIcon className={cn("size-4", className)} />;
    if (orientation === "right") return <ChevronRightIcon className={cn("size-4", className)} />;
    return <ChevronDownIcon className={cn("size-4", className)} />;
}

function Calendar({ className, classNames, showOutsideDays = true, ...props }: ComponentProps<typeof DayPicker>) {
    const defaults = getDefaultClassNames();
    return (
        <DayPicker
            showOutsideDays={showOutsideDays}
            className={cn("w-fit", className)}
            classNames={{
                root: cn("w-fit", defaults.root),
                months: cn("relative flex flex-col gap-4", defaults.months),
                month: cn("flex w-full flex-col gap-3", defaults.month),
                nav: cn("absolute inset-x-0 top-0 flex w-full items-center justify-between", defaults.nav),
                button_previous: cn(buttonVariants({ variant: "ghost" }), NAV_BUTTON, defaults.button_previous),
                button_next: cn(buttonVariants({ variant: "ghost" }), NAV_BUTTON, defaults.button_next),
                month_caption: cn("flex h-8 w-full items-center justify-center px-8", defaults.month_caption),
                caption_label: cn("text-field-label text-ink select-none", defaults.caption_label),
                month_grid: cn("w-full border-collapse", defaults.month_grid),
                weekdays: cn("flex", defaults.weekdays),
                weekday: cn("w-8 text-key text-faint select-none pointer-coarse:w-11", defaults.weekday),
                week: cn("mt-1 flex w-full", defaults.week),
                day: cn("size-8 p-0 text-center select-none pointer-coarse:size-11", defaults.day),
                day_button: cn(
                    "grid size-8 place-items-center rounded-md text-figure text-ink transition-colors hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none pointer-coarse:size-11",
                    defaults.day_button,
                ),
                selected: "[&>button]:bg-accent [&>button]:text-accent-ink",
                range_start: "rounded-l-md bg-surface-3",
                range_middle: "bg-surface-3 [&>button]:bg-transparent [&>button]:text-ink",
                range_end: "rounded-r-md bg-surface-3",
                today: "[&>button]:ring-1 [&>button]:ring-line-strong",
                outside: "[&>button]:text-faint",
                disabled: "opacity-40",
                hidden: "invisible",
                ...classNames,
            }}
            components={{ Chevron: CalendarChevron }}
            {...props}
        />
    );
}

export { Calendar };
