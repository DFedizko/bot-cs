import type { Terminal } from "@/packages/infrastructure/terminal/terminal";

export class TerminalStdoutAdapter implements Terminal {
    async print(text: string): Promise<void> {
        await Bun.write(Bun.stdout, text);
    }
}
