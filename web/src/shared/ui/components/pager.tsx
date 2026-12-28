import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildPageList } from "@/shared/lib/build-page-list";
import {
    Pagination,
    PaginationControls,
    PaginationGap,
    PaginationPage,
    PaginationPageSize,
    PaginationPages,
    PaginationStep,
    PaginationSummary,
} from "@/shared/ui/components/pagination";
import type { PaginationState } from "@/shared/lib/pagination/pagination-state";

type PagerProps = {
    pagination: PaginationState;
    unit: string;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;
};

const STEP = 1;

export function Pager({ pagination, unit, onPageChange, onPageSizeChange }: PagerProps) {
    const { page, pageCount, pageSize, pageSizes, from, to, total } = pagination;
    return (
        <Pagination className="mt-auto border-t border-line pt-4">
            <PaginationSummary>
                Showing {from}–{to} of {total} {unit}
            </PaginationSummary>
            <PaginationPageSize value={pageSize} options={pageSizes} onValueChange={onPageSizeChange} />
            <PaginationControls>
                <PaginationStep
                    aria-label="Previous page"
                    disabled={page <= STEP}
                    onClick={() => onPageChange(page - STEP)}
                >
                    <ChevronLeft aria-hidden />
                    <span className="max-sm:hidden">Previous</span>
                </PaginationStep>
                <PaginationPages>
                    {buildPageList(page, pageCount).map((entry, index) =>
                        entry === "gap" ? (
                            <PaginationGap key={`gap-${index}`} />
                        ) : (
                            <PaginationPage
                                key={entry}
                                page={entry}
                                isCurrent={entry === page}
                                onClick={() => onPageChange(entry)}
                            />
                        ),
                    )}
                </PaginationPages>
                <PaginationStep
                    aria-label="Next page"
                    disabled={page >= pageCount}
                    onClick={() => onPageChange(page + STEP)}
                >
                    <span className="max-sm:hidden">Next</span>
                    <ChevronRight aria-hidden />
                </PaginationStep>
            </PaginationControls>
        </Pagination>
    );
}
