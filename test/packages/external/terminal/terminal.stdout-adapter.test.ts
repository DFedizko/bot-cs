import { TerminalStdoutAdapter } from "@/packages/external/terminal/terminal.stdout-adapter";

const TEXT = "\nServer running at http://localhost:3000\n\n";

describe("TerminalStdoutAdapter", () => {
    it("Should write the text to stdout as it is", async () => {
        const writeSpy = jest.spyOn(Bun, "write").mockResolvedValue(TEXT.length);

        await new TerminalStdoutAdapter().print(TEXT);

        expect(writeSpy).toHaveBeenCalledWith(Bun.stdout, TEXT);
        writeSpy.mockRestore();
    });
});
