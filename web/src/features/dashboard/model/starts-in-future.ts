export const startsInFuture = (from: string, now: Date) => new Date(from).getTime() > now.getTime();
