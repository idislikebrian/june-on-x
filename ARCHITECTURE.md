# june-on-x Architecture

## Overview
X automation system for june.exe (@june_nbeta) using the official @xdevplatform/xdk TypeScript SDK.

## Authentication Flow
1. OAuth 2.0 with PKCE (Authorization Code Flow)
2. User runs `npm run auth` → generates auth URL
3. User visits URL logged in as @june_nbeta → authorizes app
4. User pastes callback URL back → code exchanged for tokens
5. Tokens (access_token, refresh_token) stored in .env
6. All subsequent API calls use stored access_token

## Scopes Required
- `tweet.read` — read tweets/mentions
- `tweet.write` — create tweets
- `users.read` — get user info (for user ID)
- `offline.access` — refresh token support

## Module Responsibilities

### src/auth.ts
- Implements full OAuth 2.0 PKCE flow
- Generates code_verifier + code_challenge
- Prints auth URL for user
- Accepts callback URL via stdin
- Exchanges code for tokens
- Outputs tokens for .env storage

### src/xClient.ts
- Loads .env via dotenv
- Creates and exports authenticated X SDK Client
- Single source of truth for the API client

### src/postTweet.ts
- Exports `postTweet(text: string)` function
- Uses client.posts.create({ text })
- Returns tweet ID
- Logs success/failure

### src/readMentions.ts
- Exports `getMentions()` function
- Gets authenticated user ID via client.users.getMe()
- Fetches recent mentions via client.users.getMentions(userId)
- Returns array of { text, authorUsername, tweetId }

### src/index.ts
- CLI entry point
- Routes commands: tweet, mentions
- Parses process.argv

## SDK API Surface
- `client.posts.create({ text })` → CreateResponse
- `client.users.getMe()` → GetMeResponse (has data.id)
- `client.users.getMentions(userId, options?)` → GetMentionsResponse
- OAuth2 class handles auth flow with PKCE
