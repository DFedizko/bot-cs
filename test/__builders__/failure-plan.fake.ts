type FailureRule = { call: RegExp; error: Error; until: number; times: number; acted: boolean };

const ALWAYS = Number.POSITIVE_INFINITY;

export class FailurePlanFake {
    private rules: FailureRule[] = [];

    failNext(call: RegExp, error: Error, times = 1): void {
        this.rules.push({ call, error, until: ALWAYS, times, acted: false });
    }

    failFor(durationMs: number, call: RegExp, error: Error): void {
        this.rules.push({ call, error, until: Date.now() + durationMs, times: ALWAYS, acted: false });
    }

    loseReplyOf(call: RegExp, error: Error): void {
        this.rules.push({ call, error, until: ALWAYS, times: 1, acted: true });
    }

    beforeActing(call: string): void {
        this.throwFirst(call, false);
    }

    afterActing(call: string): void {
        this.throwFirst(call, true);
    }

    private throwFirst(call: string, acted: boolean): void {
        this.rules = this.rules.filter((rule) => rule.times > 0 && Date.now() < rule.until);
        const rule = this.rules.find((known) => known.acted === acted && known.call.test(call));
        if (!rule) return;
        rule.times -= 1;
        throw rule.error;
    }
}
