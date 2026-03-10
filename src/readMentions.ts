import { xClient } from './xClient';

interface Mention {
  text: string;
  authorUsername: string;
  tweetId: string;
}

export async function getMentions(): Promise<Mention[]> {
  try {
    // Get the authenticated user's ID
    const meResponse = await xClient.users.getMe();
    const userId = meResponse.data?.id;

    if (!userId) {
      console.error('Could not retrieve authenticated user ID.');
      return [];
    }

    // Fetch mentions with author expansions to get usernames
    const mentionsResponse = await xClient.users.getMentions(userId, {
      expansions: ['author_id'],
      userFields: ['username'],
    });

    const tweets = mentionsResponse.data;

    if (!tweets || tweets.length === 0) {
      console.log('No mentions found.');
      return [];
    }

    // Build a map of userId -> username from includes
    const usersMap: Record<string, string> = {};
    const includedUsers = mentionsResponse.includes?.users ?? [];
    for (const user of includedUsers) {
      if (user.id && user.username) {
        usersMap[user.id] = user.username;
      }
    }

    // Map tweets to our return shape
    const mentions: Mention[] = tweets.map((tweet) => {
      const authorId = tweet.authorId;
      const authorUsername =
        authorId && usersMap[authorId]
          ? usersMap[authorId]
          : 'unknown';

      return {
        text: tweet.text ?? '',
        authorUsername,
        tweetId: tweet.id ?? '',
      };
    });

    return mentions;
  } catch (error) {
    console.error('Error fetching mentions:', error);
    return [];
  }
}
