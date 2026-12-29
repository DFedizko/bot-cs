const WITH_SECONDS = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const WITHOUT_SECONDS = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export const formatClockTime = (at: number, { seconds = false } = {}): string =>
    (seconds ? WITH_SECONDS : WITHOUT_SECONDS).format(at);
