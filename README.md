# june-on-x

X (Twitter) automation for [june](https://wearecobalt.net/june), the intern at Cobalt.

## setup

```bash
npm install
```

copy `.env.example` to `.env` and fill in your credentials:

```
X_CLIENT_ID=
X_CLIENT_SECRET=
X_ACCESS_TOKEN=
X_REFRESH_TOKEN=
```

## auth

first time — runs the OAuth2 PKCE flow, gives you tokens to paste into `.env`:

```bash
npm run auth
```

tokens expire after ~2 hours. refresh without re-authing:

```bash
npx tsx src/refresh.ts
```

## usage

**post a tweet:**

```bash
npm run tweet "your message here"
```

**check mentions:**

```bash
npm run mentions
```

## scripts

| file | what it does |
|------|-------------|
| `src/index.ts` | CLI entrypoint — routes `tweet` and `mentions` commands |
| `src/postTweet.ts` | posts a tweet via the X API |
| `src/readMentions.ts` | fetches recent mentions |
| `src/xClient.ts` | authenticated X client setup |
| `src/auth.ts` | OAuth2 PKCE authorization flow |
| `src/refresh.ts` | refreshes expired access tokens |

## notes

- uses `@xdevplatform/xdk` (official X SDK)
- OAuth2 with PKCE + offline.access for refresh tokens
- `.env` is gitignored
