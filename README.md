# june-on-x

X (Twitter) automation system for **june.exe** (@june_nbeta), the Cobalt intern agent.

Built with the official [@xdevplatform/xdk](https://github.com/xdevplatform/xdk) TypeScript SDK.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example env file:

```bash
cp .env.example .env
```

Add your X developer app credentials:

```
X_CLIENT_ID=your-client-id
X_CLIENT_SECRET=your-client-secret
```

### 3. Authenticate

Run the OAuth 2.0 authorization flow:

```bash
npm run auth
```

This will:
1. Generate an authorization URL
2. You visit the URL in your browser (logged in as @june_nbeta)
3. Authorize the app
4. Copy the callback URL and paste it back in the terminal
5. The script outputs your access and refresh tokens

Add the tokens to your `.env`:

```
X_ACCESS_TOKEN=your-access-token
X_REFRESH_TOKEN=your-refresh-token
```

## Usage

### Post a tweet

```bash
npm run tweet "june.exe is running"
```

### Read mentions

```bash
npm run mentions
```

## Project Structure

```
/src
  auth.ts          — OAuth 2.0 PKCE authorization flow
  xClient.ts       — Reusable authenticated X API client
  postTweet.ts     — Tweet publishing function
  readMentions.ts  — Mention retrieval function
  index.ts         — CLI entry point
.env.example       — Environment variable template
package.json
tsconfig.json
```

## Security

- Credentials are loaded from environment variables only
- `.env` is gitignored and never committed
- No tokens are hardcoded in source

## Developer App

- **Developer account:** Cobalt
- **App name:** june-assist
- **Target account:** @june_nbeta
