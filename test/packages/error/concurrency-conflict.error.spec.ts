import { ConcurrencyConflictError } from "@/packages/error/concurrency-conflict.error";

describe("ConcurrencyConflictError", () => {
    it("Should name the stream and the version the writer expected", () => {
        const error = new ConcurrencyConflictError("order-42", 2);

        expect([error.code, error.message]).toEqual([
            "CONCURRENCY_CONFLICT",
            'Stream "order-42" is no longer at version 2',
        ]);
    });
});
