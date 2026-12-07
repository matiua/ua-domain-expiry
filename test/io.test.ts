import assert from "node:assert/strict";
import { createServer } from "node:net";
import { test } from "node:test";
import { sendTelegram } from "../src/telegram.ts";
import { queryWhois } from "../src/whois.ts";

test("queryWhois sends the domain and reads the whole reply", async () => {
  let asked = "";
  const server = createServer((socket) => {
    socket.on("data", (chunk) => {
      asked += chunk.toString();
      socket.end("domain: example.ua\nexpires: 2027-01-01 00:00:00+02\n");
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as { port: number };
  try {
    const reply = await queryWhois(" example.ua ", { host: "127.0.0.1", port });
    assert.equal(asked, "example.ua\r\n");
    assert.match(reply, /expires: 2027-01-01/);
  } finally {
    server.close();
  }
});

test("queryWhois gives up after the timeout", async () => {
  const server = createServer(() => {});
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as { port: number };
  try {
    await assert.rejects(queryWhois("example.ua", { host: "127.0.0.1", port, timeoutMs: 150 }), /timed out/);
  } finally {
    server.close();
  }
});

test("sendTelegram posts the message and keeps the token out of errors", async () => {
  const calls: { url: string; body: string }[] = [];
  const ok = async (url: string, init: { body: string }) => {
    calls.push({ url, body: init.body });
    return { ok: true, status: 200, text: async () => "" };
  };
  await sendTelegram({ token: "123:SECRET", chatId: "42" }, "hello", ok);
  assert.equal(calls[0]!.url, "https://api.telegram.org/bot123:SECRET/sendMessage");
  assert.deepEqual(JSON.parse(calls[0]!.body), { chat_id: "42", text: "hello", disable_web_page_preview: true });

  const bad = async () => ({ ok: false, status: 401, text: async () => '{"description":"Unauthorized"}' });
  await assert.rejects(sendTelegram({ token: "123:SECRET", chatId: "42" }, "x", bad), (error: Error) => {
    assert.match(error.message, /401/);
    assert.ok(!error.message.includes("SECRET"));
    return true;
  });
});
