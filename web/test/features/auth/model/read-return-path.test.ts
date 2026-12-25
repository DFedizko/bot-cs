import { describe, expect, it } from "bun:test";
import { readReturnPath } from "@/features/auth/model/read-return-path";

const INSIDE_THE_APP = ["/", "/accounts/6528461/trades", "/accounts/6528461/wanted-items?page=2&q=a%20b#top"];
const OUTSIDE_THE_APP = [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "javascript:alert(1)",
    "accounts/6528461",
    "//[",
    "",
];
const NOT_TEXT = [undefined, null, 7, { path: "/" }, [["/accounts"]]];
const SIGN_IN_PAGES = ["/sign-in", "/sign-in?returnTo=/accounts", "/sign-in/", "/./sign-in"];

describe("readReturnPath", () => {
    it.each(INSIDE_THE_APP)("Should keep %s, a page of the app", (path) => {
        expect(readReturnPath(path)).toBe(path);
    });

    it.each(OUTSIDE_THE_APP)("Should go home instead of %p, outside the app", (path) => {
        expect(readReturnPath(path)).toBe("/");
    });

    it.each(NOT_TEXT)("Should go home instead of %p, not a path", (value) => {
        expect(readReturnPath(value)).toBe("/");
    });

    it.each(SIGN_IN_PAGES)("Should go home instead of back to %s", (path) => {
        expect(readReturnPath(path)).toBe("/");
    });
});
