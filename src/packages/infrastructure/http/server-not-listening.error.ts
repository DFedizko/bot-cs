export class ServerNotListeningError extends Error {
    constructor() {
        super("The server has no port until it listens");
    }
}
