export function timeUntilTomorrow(now: number): number {
    const today = new Date(now);
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).getTime() - now;
}
