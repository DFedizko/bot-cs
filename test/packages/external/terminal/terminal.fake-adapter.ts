import type { Terminal } from "@/packages/infrastructure/terminal/terminal";

export class TerminalFakeAdapter implements Terminal {
    readonly printed: string[] = [];

    async print(text: string): Promise<void> {
        this.printed.push(text);
    }
}
