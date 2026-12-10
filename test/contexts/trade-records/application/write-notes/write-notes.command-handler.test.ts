import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { WRITE_NOTES_HANDLER } from "@/contexts/trade-records/external/di/trade-records.identifiers";
import { WriteNotesCommand } from "@/contexts/trade-records/application/write-notes/write-notes.command";
import { TradeRecordNotFoundError } from "@/contexts/trade-records/application/trade-record-not-found.error";
import { UUID } from "@/packages/domain-primitives/uuid";
import { boughtRecord } from "../../domain/trade-record/__builders__/trade-record.builder";
import { projectionOf, saved } from "../__builders__/saved-trade-record.builder";

const NOTES = "Bought by hand during the major";
const WRITTEN_AT = 1_700_000_000_000;
const writeNotes = (tradeRecordId: string) => new WriteNotesCommand({ tradeRecordId, notes: NOTES, at: WRITTEN_AT });

let container: Container;

describe("WriteNotesCommandHandler", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should keep the notes the user wrote on the trade record", async () => {
        const record = await saved(container, boughtRecord());

        await container.get(WRITE_NOTES_HANDLER).handle(writeNotes(record.getId().getValue()));

        const [row] = await projectionOf(container);
        expect(row.notes).toBe(NOTES);
    });

    it("Should refuse a trade record that does not exist", async () => {
        await expect(container.get(WRITE_NOTES_HANDLER).handle(writeNotes(UUID.create().getValue()))).rejects.toThrow(
            TradeRecordNotFoundError,
        );
    });
});
