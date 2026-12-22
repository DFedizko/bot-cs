import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";

const ACCOUNT_ID = 303119;
const DEPOSIT_ID = 9001;
const TRADE_ID = 77;
const TRACE_ID_PATTERN = /^[0-9a-f]{32}$/;
const SPAN_ID_PATTERN = /^[0-9a-f]{16}$/;
const LATER = 1;

const nextTurn = () => new Promise((resolve) => setTimeout(resolve, LATER));

describe("LogContextAlsAdapter", () => {
    it("Should have no fields outside a run", () => {
        const context = new LogContextAlsAdapter();

        const fields = context.fields();

        expect(fields).toEqual({});
    });

    it("Should give the fields of the current run", () => {
        const context = new LogContextAlsAdapter();

        const fields = context.run({ accountId: ACCOUNT_ID }, () => context.fields());

        expect(fields).toMatchObject({ accountId: ACCOUNT_ID });
    });

    it("Should keep the fields across an await", async () => {
        const context = new LogContextAlsAdapter();

        const fields = await context.run({ accountId: ACCOUNT_ID }, async () => {
            await nextTurn();
            return context.fields();
        });

        expect(fields).toMatchObject({ accountId: ACCOUNT_ID });
    });

    it("Should merge the fields of a nested run into its parent's", () => {
        const context = new LogContextAlsAdapter();

        const fields = context.run({ accountId: ACCOUNT_ID }, () =>
            context.run({ depositId: DEPOSIT_ID }, () => context.fields()),
        );

        expect(fields).toMatchObject({ accountId: ACCOUNT_ID, depositId: DEPOSIT_ID });
    });

    it("Should keep concurrent runs apart", async () => {
        const context = new LogContextAlsAdapter();
        const readAfterATurn = async () => {
            await nextTurn();
            return context.fields();
        };

        const [first, second] = await Promise.all([
            context.run({ depositId: DEPOSIT_ID }, readAfterATurn),
            context.run({ tradeId: TRADE_ID }, readAfterATurn),
        ]);

        expect([first.tradeId, second.depositId]).toEqual([undefined, undefined]);
    });

    it("Should start a trace in a W3C trace id format at the outermost run", () => {
        const context = new LogContextAlsAdapter();

        const fields = context.run({}, () => context.fields());

        expect(fields.traceId).toMatch(TRACE_ID_PATTERN);
    });

    it("Should keep the trace of the outer run in a nested run", () => {
        const context = new LogContextAlsAdapter();

        const [outer, inner] = context.run({}, () => [context.fields(), context.run({}, () => context.fields())]);

        expect(inner.traceId).toBe(outer.traceId);
    });

    it("Should give each run its own span, child of the outer one", () => {
        const context = new LogContextAlsAdapter();

        const [outer, inner] = context.run({}, () => [context.fields(), context.run({}, () => context.fields())]);

        expect(inner).toMatchObject({ spanId: expect.stringMatching(SPAN_ID_PATTERN), parentSpanId: outer.spanId });
    });

    it("Should run restored work with exactly the restored fields, whatever the caller's", () => {
        const context = new LogContextAlsAdapter();

        const fields = context.run({ tradeId: TRADE_ID }, () =>
            context.restore({ depositId: DEPOSIT_ID }, () => context.fields()),
        );

        expect(fields).toEqual({ depositId: DEPOSIT_ID });
    });
});
