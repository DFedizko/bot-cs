const IGNORED_MARKS = /[|()]/g;

export const normalizeMockText = (text: string) => text.replace(IGNORED_MARKS, " ").toLowerCase().trim();
