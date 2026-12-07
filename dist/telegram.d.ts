export type TelegramTarget = {
    token: string;
    chatId: string;
};
type Fetch = (url: string, init: {
    method: string;
    headers: Record<string, string>;
    body: string;
}) => Promise<{
    ok: boolean;
    status: number;
    text(): Promise<string>;
}>;
/** Sends a plain-text message through the Telegram Bot API. Throws with the API's reason on failure. */
export declare function sendTelegram(target: TelegramTarget, text: string, fetchImpl?: Fetch): Promise<void>;
export {};
