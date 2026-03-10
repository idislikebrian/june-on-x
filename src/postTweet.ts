import { xClient } from './xClient';

export async function postTweet(text: string): Promise<string | undefined> {
  try {
    const response = await xClient.posts.create({ text });
    const id = response.data?.id;
    console.log(`Tweet posted successfully! ID: ${id}`);
    return id;
  } catch (error) {
    console.error('Failed to post tweet:', error);
  }
}

// Allow direct execution: npx tsx src/postTweet.ts "hello world"
if (process.argv[1] && process.argv[1].includes('postTweet')) {
  const text = process.argv[2];
  if (!text) {
    console.error('Usage: npx tsx src/postTweet.ts "your tweet text"');
    process.exit(1);
  }
  postTweet(text);
}
