import type { HttpRequest, HttpResponse } from "../http/http-server";

export type SignInStart = {
    returnTo: string;
};

export type SignInUrl = {
    url: string;
};

export interface SignInFlow {
    start(request: HttpRequest, start: SignInStart): Promise<HttpResponse>;
    finish(request: HttpRequest): Promise<HttpResponse>;
    signOut(request: HttpRequest): Promise<HttpResponse>;
}
