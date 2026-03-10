import 'dotenv/config';
import { Client, ClientConfig } from '@xdevplatform/xdk';

const accessToken = process.env.X_ACCESS_TOKEN;
if (!accessToken) {
  throw new Error('X_ACCESS_TOKEN is required. Run: npm run auth');
}

const config: ClientConfig = {
  accessToken: accessToken,
};

export const xClient = new Client(config);
