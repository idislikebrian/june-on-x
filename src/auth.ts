import 'dotenv/config';
import * as readline from 'readline';
import {
  OAuth2,
  OAuth2Config,
  OAuth2Token,
  generateCodeVerifier,
  generateCodeChallenge,
} from '@xdevplatform/xdk';

const clientId = process.env.X_CLIENT_ID;
const clientSecret = process.env.X_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error('Error: X_CLIENT_ID and X_CLIENT_SECRET must be set in your .env file.');
  process.exit(1);
}

async function promptUser(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main(): Promise<void> {
  const oauth2Config: OAuth2Config = {
    clientId: clientId!,
    clientSecret: clientSecret!,
    redirectUri: 'http://localhost:3000/callback',
    scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
  };

  const oauth2 = new OAuth2(oauth2Config);

  // Generate PKCE parameters
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  oauth2.setPkceParameters(codeVerifier, codeChallenge);

  // Generate authorization URL
  const state = 'june-auth-state';
  const authUrl = await oauth2.getAuthorizationUrl(state);

  console.log('\n=== X (Twitter) OAuth 2.0 Authorization ===\n');
  console.log('1. Visit this URL in your browser:\n');
  console.log(`   ${authUrl}\n`);
  console.log('2. Authorize the app.');
  console.log('3. You will be redirected to http://localhost:3000/callback?code=...');
  console.log('   (The page won\'t load — that\'s fine. Copy the full URL from your browser.)\n');

  const callbackUrl = await promptUser('Paste the full callback URL here: ');

  let code: string | null = null;
  try {
    const parsed = new URL(callbackUrl);
    code = parsed.searchParams.get('code');
  } catch {
    console.error('Error: Could not parse the callback URL. Please make sure you pasted the full URL.');
    process.exit(1);
  }

  if (!code) {
    console.error('Error: No "code" parameter found in the callback URL.');
    process.exit(1);
  }

  console.log('\nExchanging authorization code for tokens...');

  let tokens: OAuth2Token;
  try {
    tokens = await oauth2.exchangeCode(code, codeVerifier);
  } catch (err) {
    console.error('Error exchanging code for tokens:', err);
    process.exit(1);
  }

  console.log('\n=== Authorization Successful! ===\n');
  console.log('Add these to your .env file:\n');
  console.log(`X_ACCESS_TOKEN=${tokens.access_token}`);
  if (tokens.refresh_token) {
    console.log(`X_REFRESH_TOKEN=${tokens.refresh_token}`);
  } else {
    console.log('# Note: No refresh token returned (offline.access scope may not have been granted)');
  }
  console.log('');
}

main();
