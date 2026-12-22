export interface Terminal {
    print(text: string): Promise<void>;
}
