import type { ActivityMessage } from "../model/activity/activity-message";
import type { Cancel, PageClock } from "./ports/page-clock";

export class MessageBatch {
    private messages: ReadonlyArray<ActivityMessage> = [];
    private cancelFlush: Cancel | null = null;

    constructor(
        private readonly page: PageClock,
        private readonly onFlush: (messages: ReadonlyArray<ActivityMessage>) => void,
    ) {}

    add(message: ActivityMessage): void {
        this.messages = [...this.messages, message];
        this.cancelFlush ??= this.page.onNextFrame(() => this.flush());
    }

    clear(): void {
        this.cancelFlush?.();
        this.cancelFlush = null;
        this.messages = [];
    }

    private flush(): void {
        const { messages } = this;
        this.clear();
        this.onFlush(messages);
    }
}
