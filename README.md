# ua-domain-expiry

Know before your `.ua` domain or its DNS dies.

- **Expiry from the registry.** Reads the date straight from `whois.ua` (port 43), the server for `.ua` and its second levels (`com.ua`, `kiev.ua`, `org.ua` and the rest). No API keys, no third-party service.
- **DNS that is actually alive.** A domain can be paid for and still be dark: when the DNS hosting behind its nameservers lapses, whois looks fine while the site and mail stop working. Every nameserver listed in whois is asked for the zone's SOA directly.
- **Reminders that don't go quiet.** Telegram messages 30, 14, 3, 1 and 0 days before expiry, then **every day** after it, until someone renews. Registry holds (`clientHold`, `redemptionPeriod`, `pendingDelete`) are reported too.
- **Runs anywhere.** A CLI, a small library with types, and a GitHub Action, so a daily check needs no server at all. Zero runtime dependencies.

It exists because a nameserver service without auto-renewal lapsed on a live shop, and nobody noticed until things broke.

## GitHub Action (no server)

Create a bot with [@BotFather](https://t.me/BotFather), send it any message, and take your chat id from `https://api.telegram.org/bot<TOKEN>/getUpdates`. Add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as repository secrets, then:

```yaml
# .github/workflows/domains.yml
name: Domains
on:
  schedule:
    - cron: "15 6 * * *"
  workflow_dispatch:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: matiua/ua-domain-expiry@v0
        with:
          domains: example.com.ua example.ua
          telegram-token: ${{ secrets.TELEGRAM_BOT_TOKEN }}
          telegram-chat-id: ${{ secrets.TELEGRAM_CHAT_ID }}
```

| Input | Default | |
|---|---|---|
| `domains` | | Spaces or commas between domains |
| `days` | `30,14,3,1,0` | Reminder days before expiry |
| `lang` | `uk` | `uk` or `en` |
| `telegram-token`, `telegram-chat-id` | | Without them the job only logs |
| `fail-on-problem` | `true` | Red job when expired, 3 days or less, or DNS down |

## CLI

```bash
npx github:matiua/ua-domain-expiry example.com.ua example.ua
```

```text
example.com.ua: спливає через 14 днів (2027-03-01)

example.ua: спливає через 230 днів (2027-07-26)
```

```text
Options:
  --days 30,14,3,1,0   reminder days before expiry (expired domains remind daily)
  --tz Europe/Kyiv     time zone for "today"
  --lang uk|en         message language (default uk)
  --telegram           send a message when something needs attention
                       (needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID)
  --always             with --telegram, send even when nothing is due
  --no-dns             skip the nameserver check
  --json               print reports as JSON
  --whois-host HOST    another whois server (allows non-.ua domains)
```

Exit codes: `0` fine, `1` usage or delivery error, `2` expired, 3 days or less, or broken. Handy for cron and CI.

## Library

```ts
import { checkDomain, formatReport, needsAttention, sendTelegram } from "ua-domain-expiry";

const report = await checkDomain("example.com.ua");
// { domain, expires: "2027-03-01", daysLeft: 84, state: "ok", stage: null,
//   registrar, status: [...], nameservers: [{ host, ok }], problems: [] }

if (needsAttention(report)) {
  await sendTelegram({ token, chatId }, formatReport(report, "en"));
}
```

The pieces are exported on their own too: `queryWhois`, `parseWhois`, `checkNameservers`, `reminderStage`, `daysLeft`, `today`. `reminderStage` returns a key such as `d14` or `expired:2026-12-03`, so if you run the check more than once a day you can store it and send each reminder once.

## Українською

Перевіряє домени `.ua` щодня: дату закінчення бере прямо з `whois.ua`, а ще питає кожен DNS-сервер домену, чи він досі відповідає. Буває, що домен оплачено, а послуга DNS у реєстратора спливла без автопродовження: whois показує, що все гаразд, а сайт і пошта вже не працюють.

Нагадує в Telegram за 30, 14, 3, 1 день і в сам день, а після закінчення щодня, доки не продовжите. Найпростіше запускати через GitHub Actions за прикладом вище: сервер не потрібен.

## Development

```bash
npm install
npm test        # node --test, no network needed
npm run build   # dist/ is committed so the Action runs without a build step
```

MIT
