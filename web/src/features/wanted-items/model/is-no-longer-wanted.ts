import { NoLongerWantedError } from "./no-longer-wanted.error";

export const isNoLongerWanted = (error: unknown) => error instanceof NoLongerWantedError;
