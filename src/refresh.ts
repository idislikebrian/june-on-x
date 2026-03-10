import 'dotenv/config';
import { OAuth2, OAuth2Config } from '@xdevplatform/xdk';
import * as fs from 'fs';
import * as path from 'path';

const clientId = process.env.X_CLIENT_ID!;
const clientSecret = process.env.X_CLIENT_SECRET!;
const refreshToken = process.env.X_REFRESH_TOKEN!;

if (!clientId || !clientSecret || !refreshToken) {
  console.error('Missing X_CLIENT_ID, X_CLIENT_SECRET, or X_REFRESH_TOKEN');
  process.exit(1);
}

async function main() {
  const oauth2Config: OAuth2Config = {
    clientId,
    clientSecret,
    redirectUri: 'https://wearecobalt.net',
    scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
  };

  const oauth2 = new OAuth2(oauth2Config);

  console.log('Refreshing access token...');
  const tokens = await oauth2.refreshToken(refreshToken);

  console.log('Token refreshed successfully!');

  // Update .env file
  const envPath = path.join(__dirname, '..', '.env');
  let envContent = fs.readFileSync(envPath, 'utf8');
  envContent = envContent.replace(/X_ACCESS_TOKEN=.*/, `X_ACCESS_TOKEN=${tokens.access_token}`);
  if (tokens.refresh_token) {
    envContent = envContent.replace(/X_REFRESH_TOKEN=.*/, `X_REFRESH_TOKEN=${tokens.refresh_token}`);
  }
  fs.writeFileSync(envPath, envContent);

  console.log('.env updated with new tokens.');
}

main().catch(err => {
  console.error('Refresh failed:', err);
  process.exit(1);
});
