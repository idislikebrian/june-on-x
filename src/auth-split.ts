import 'dotenv/config';
import {
  OAuth2,
  OAuth2Config,
  OAuth2Token,
  generateCodeVerifier,
  generateCodeChallenge,
} from '@xdevplatform/xdk';
import * as fs from 'fs';

const clientId = process.env.X_CLIENT_ID;
const clientSecret = process.env.X_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  console.error('Error: X_CLIENT_ID and X_CLIENT_SECRET must be set in your .env file.');
  process.exit(1);
}

const VERIFIER_FILE = '/tmp/june-pkce-verifier.txt';

async function step1() {
  const oauth2Config: OAuth2Config = {
    clientId: clientId!,
    clientSecret: clientSecret!,
    redirectUri: 'https://wearecobalt.net',
    scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
  };

  const oauth2 = new OAuth2(oauth2Config);
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);
  oauth2.setPkceParameters(codeVerifier, codeChallenge);

  // Save verifier to disk so step2 can use it
  fs.writeFileSync(VERIFIER_FILE, codeVerifier);

  const state = 'june-auth-state';
  const authUrl = await oauth2.getAuthorizationUrl(state);

  console.log('\n=== Step 1: Generate Auth URL ===\n');
  console.log('Visit this URL:\n');
  console.log(`   ${authUrl}\n`);
  console.log('After authorizing, copy the full callback URL and run:');
  console.log('   npx tsx src/auth-step2.ts "FULL_CALLBACK_URL"\n');
  console.log(`PKCE verifier saved to ${VERIFIER_FILE}`);
}

async function step2(callbackUrl: string) {
  if (!fs.existsSync(VERIFIER_FILE)) {
    console.error('Error: No PKCE verifier found. Run step1 first.');
    process.exit(1);
  }

  const codeVerifier = fs.readFileSync(VERIFIER_FILE, 'utf-8').trim();

  let code: string | null = null;
  try {
    const parsed = new URL(callbackUrl);
    code = parsed.searchParams.get('code');
  } catch {
    console.error('Error: Could not parse the callback URL.');
    process.exit(1);
  }

  if (!code) {
    console.error('Error: No "code" parameter found in the callback URL.');
    process.exit(1);
  }

  const oauth2Config: OAuth2Config = {
    clientId: clientId!,
    clientSecret: clientSecret!,
    redirectUri: 'https://wearecobalt.net',
    scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
  };

  const oauth2 = new OAuth2(oauth2Config);

  console.log('Exchanging code for tokens...');

  let tokens: OAuth2Token;
  try {
    tokens = await oauth2.exchangeCode(code, codeVerifier);
  } catch (err) {
    console.error('Error exchanging code:', err);
    process.exit(1);
  }

  console.log('\n=== Authorization Successful! ===\n');
  console.log('Add these to your .env file:\n');
  console.log(`X_ACCESS_TOKEN=${tokens.access_token}`);
  if (tokens.refresh_token) {
    console.log(`X_REFRESH_TOKEN=${tokens.refresh_token}`);
  }

  // Clean up
  fs.unlinkSync(VERIFIER_FILE);
}

const command = process.argv[2];
if (command === 'step2') {
  const url = process.argv[3];
  if (!url) {
    console.error('Usage: npx tsx src/auth-step2.ts step2 "CALLBACK_URL"');
    process.exit(1);
  }
  step2(url);
} else {
  step1();
}
