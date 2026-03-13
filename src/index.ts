import { postTweet } from './postTweet';
import { uploadMedia } from './uploadMedia';
import { getMentions } from './readMentions';
import path from 'path';

function printUsage(): void {
  console.log(`Usage:
  npm run tweet "your message"
  npm run tweet "your message" -- --image photo.jpg
  npm run tweet "multiple pics" -- --image img1.jpg --image img2.png
  npm run mentions`);
}

/**
 * Parse --image flags from an args array.
 * Returns the image paths and the remaining (non-flag) args.
 */
function parseImageFlags(args: string[]): { imagePaths: string[]; remainingArgs: string[] } {
  const imagePaths: string[] = [];
  const remainingArgs: string[] = [];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--image' && i + 1 < args.length) {
      imagePaths.push(args[i + 1]);
      i++; // skip the path value
    } else {
      remainingArgs.push(args[i]);
    }
  }

  return { imagePaths, remainingArgs };
}

/**
 * Validate media constraints:
 * - Max 4 images (jpg/png/gif/webp treated as images unless gif)
 * - Max 1 GIF
 * - Max 1 video
 * - Cannot mix types
 */
function validateMediaPaths(imagePaths: string[]): void {
  if (imagePaths.length === 0) return;

  const gifs   = imagePaths.filter((p) => /\.gif$/i.test(p));
  const videos = imagePaths.filter((p) => /\.mp4$/i.test(p));
  const images = imagePaths.filter((p) => /\.(jpg|jpeg|png|webp)$/i.test(p));
  const unsupported = imagePaths.filter(
    (p) => !/\.(jpg|jpeg|png|webp|gif|mp4)$/i.test(p),
  );

  if (unsupported.length > 0) {
    throw new Error(
      `Unsupported file type(s): ${unsupported.join(', ')}. ` +
      `Allowed: jpg, jpeg, png, webp, gif, mp4`,
    );
  }

  const typeCount = [gifs.length > 0, videos.length > 0, images.length > 0].filter(Boolean).length;
  if (typeCount > 1) {
    throw new Error(
      'Cannot mix images, GIFs, and videos in a single tweet. Use one type only.',
    );
  }

  if (gifs.length > 1) {
    throw new Error('Only 1 GIF is allowed per tweet.');
  }

  if (videos.length > 1) {
    throw new Error('Only 1 video is allowed per tweet.');
  }

  if (images.length > 4) {
    throw new Error(`Too many images: ${images.length}. Maximum is 4 per tweet.`);
  }
}

async function main(): Promise<void> {
  const command = process.argv[2];

  if (!command) {
    printUsage();
    process.exit(0);
  }

  switch (command) {
    case 'tweet': {
      // Collect all remaining args after 'tweet', filtering bare '--' separators npm may inject.
      const rawArgs = process.argv.slice(3).filter((arg) => arg !== '--');

      // Split into --image flags and the text portion
      const { imagePaths, remainingArgs } = parseImageFlags(rawArgs);
      const text = remainingArgs.join(' ').trim();

      if (!text) {
        console.error('Error: No tweet text provided.');
        printUsage();
        process.exit(1);
      }

      // Validate media constraints before uploading
      try {
        validateMediaPaths(imagePaths);
      } catch (err) {
        console.error(`Error: ${(err as Error).message}`);
        process.exit(1);
      }

      // Upload media files (if any) and collect media_ids
      let mediaIds: string[] | undefined;

      if (imagePaths.length > 0) {
        console.log(`Uploading ${imagePaths.length} media file(s)…`);
        try {
          const uploadedIds = await Promise.all(
            imagePaths.map((p) => uploadMedia(path.resolve(p))),
          );
          mediaIds = uploadedIds;
          console.log(`Media uploaded. IDs: ${mediaIds.join(', ')}`);
        } catch (err) {
          console.error(`Media upload failed: ${(err as Error).message}`);
          process.exit(1);
        }
      }

      console.log(`Posting tweet: "${text}"`);
      await postTweet(text, mediaIds);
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
