import { io, type SocketOptions, type ManagerOptions, type Socket } from "socket.io-client";
import type { WsClient } from "../../../infrastructure/web-socket/ws-client";

export class WsClientSocketIoAdapter implements WsClient {
    private static readonly RECONNECT_ATTEMPT = "reconnect_attempt";
    private readonly socket: Socket;

    constructor(url: string, options?: Partial<ManagerOptions & SocketOptions>) {
        this.socket = io(url, options);
    }

    emit<T = unknown>(event: string, data: T): void {
        this.socket.emit(event, data);
    }

    on<T = unknown>(event: "connect" | string, callback: (data: T) => void): void {
        if (event === WsClientSocketIoAdapter.RECONNECT_ATTEMPT)
            return void this.socket.io.on(
                WsClientSocketIoAdapter.RECONNECT_ATTEMPT,
                callback as (attempt: number) => void,
            );
        this.socket.on(event, callback);
    }

    close(): void {
        this.socket.close();
    }
}
