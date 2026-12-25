// Docs: https://docs.csgoempire.com/reference/getting-started-with-your-api.md, checked 2026-12-25: 120 requests per
// 60 seconds to any endpoint, per IP; going over blocks every endpoint for 60 seconds with a 429.
export class CsgRequestMeterFake {
    static readonly MAX_REQUESTS = 120;
    static readonly WINDOW_MS = 60_000;
    static readonly BLOCK_MS = 60_000;
    refusals = 0;
    busiestWindow = 0;
    private requests: number[] = [];
    private blockedUntil = 0;

    admits(): boolean {
        const now = Date.now();
        if (now < this.blockedUntil) return this.refuse();
        this.requests = [...this.requests.filter((at) => now - at < CsgRequestMeterFake.WINDOW_MS), now];
        this.busiestWindow = Math.max(this.busiestWindow, this.requests.length);
        if (this.requests.length <= CsgRequestMeterFake.MAX_REQUESTS) return true;
        this.blockedUntil = now + CsgRequestMeterFake.BLOCK_MS;
        return this.refuse();
    }

    spendTheLimit(): void {
        Array.from({ length: CsgRequestMeterFake.MAX_REQUESTS }, () => this.requests.push(Date.now()));
    }

    private refuse(): boolean {
        this.refusals += 1;
        return false;
    }
}
