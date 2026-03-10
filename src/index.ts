import { postTweet } from './postTweet';
import { getMentions } from './readMentions';

function printUsage(): void {
  console.log(`Usage:
  npm run tweet "your message"
  npm run mentions`);
}

async function main(): Promise<void> {
  const command = process.argv[2];

  if (!command) {
    printUsage();
    process.exit(0);
  }

  switch (command) {
    case 'tweet': {
      // Collect all remaining args after 'tweet', joining them as the message.
      // npm run tweet "hello" produces: [node, index.ts, tweet, 'hello']
      // npm run tweet -- "hello" produces: [node, index.ts, tweet, '--', 'hello']
      // Filter out any bare '--' separators npm may inject.
      const rawArgs = process.argv.slice(3).filter((arg) => arg !== '--');
      const text = rawArgs.join(' ').trim();

      if (!text) {
        console.error('Error: No tweet text provided.');
        printUsage();
        process.exit(1);
      }

      console.log(`Posting tweet: "${text}"`);
      await postTweet(text);
      break;
    }

    case 'mentions': {
      console.log('Fetching mentions...\n');
      const mentions = await getMentions();

      if (mentions.length === 0) {
        console.log('No mentions to display.');
        break;
      }

      console.log(`Found ${mentions.length} mention(s):\n`);
      mentions.forEach((mention, index) => {
        console.log(`[${index + 1}] @${mention.authorUsername}`);
        console.log(`    Tweet ID : ${mention.tweetId}`);
        console.log(`    Text     : ${mention.text}`);
        console.log();
      });
      break;
    }

    default: {
      console.error(`Unknown command: "${command}"\n`);
      printUsage();
      process.exit(1);
    }
  }
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
