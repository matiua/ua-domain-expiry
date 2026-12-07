/** Sends a plain-text message through the Telegram Bot API. Throws with the API's reason on failure. */
export async function sendTelegram(target, text, fetchImpl = fetch) {
    const response = await fetchImpl(`https://api.telegram.org/bot${target.token}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: target.chatId, text, disable_web_page_preview: true }),
    });
    if (!response.ok) {
        const body = await response.text().catch(() => "");
        // Never echo the token: the URL is not part of the error.
        throw new Error(`Telegram sendMessage failed (${response.status}): ${body.slice(0, 200)}`);
    }
}
