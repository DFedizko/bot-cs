import { HOME_PATH } from "./home-path";

const ANY_ORIGIN = "https://app.invalid";
const SIGN_IN_PATH = /^\/sign-in\/?$/;

const staysInsideApp = (path: string) => {
    const url = path.startsWith(HOME_PATH) ? URL.parse(path, ANY_ORIGIN) : null;
    return url?.origin === ANY_ORIGIN && !SIGN_IN_PATH.test(url.pathname);
};

export const readReturnPath = (value: unknown): string =>
    typeof value === "string" && staysInsideApp(value) ? value : HOME_PATH;
