import type { Cancel, PageClock } from "@/features/auctions/view-model/ports/page-clock";

type Task = { at: number; run: () => void; period?: number };

const FRAME_MS = 16;

export class FakePageClock implements PageClock {
    private time = 5_000;
    private tasks: ReadonlyArray<Task> = [];

    elapsed(): number {
        return this.time;
    }

    onNextFrame(run: () => void): Cancel {
        return this.schedule({ at: this.time + FRAME_MS, run });
    }

    every(period: number, run: () => void): Cancel {
        return this.schedule({ at: this.time + period, run, period });
    }

    after(delayMs: number, run: () => void): Cancel {
        return this.schedule({ at: this.time + delayMs, run });
    }

    waiting(): number {
        return this.tasks.length;
    }

    advance(ms: number): void {
        const until = this.time + ms;
        const next = this.tasks
            .filter(({ at }) => at <= until)
            .sort((first, second) => first.at - second.at)
            .at(0);
        this.time = next ? next.at : until;
        if (!next) return;
        this.runTask(next);
        this.advance(until - this.time);
    }

    private schedule(task: Task): Cancel {
        this.tasks = [...this.tasks, task];
        return () => {
            this.tasks = this.tasks.filter((known) => known !== task);
        };
    }

    private runTask(task: Task): void {
        if (task.period) task.at += task.period;
        else this.tasks = this.tasks.filter((known) => known !== task);
        task.run();
    }
}
