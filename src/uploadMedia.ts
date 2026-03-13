import fs from 'fs';
import path from 'path';
import { xClient } from './xClient';

const CHUNK_SIZE = 1024 * 1024; // 1MB

// File size limits
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;   // 5MB
const MAX_GIF_BYTES   = 15 * 1024 * 1024;  // 15MB
const MAX_VIDEO_BYTES = 512 * 1024 * 1024; // 512MB

type SupportedExt = 'jpg' | 'jpeg' | 'png' | 'webp' | 'gif' | 'mp4';

interface MediaTypeInfo {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'video/mp4';
  mediaCategory: 'tweet_image' | 'tweet_gif' | 'tweet_video';
  maxBytes: number;
}

const EXT_MAP: Record<SupportedExt, MediaTypeInfo> = {
  jpg:  { mimeType: 'image/jpeg',  mediaCategory: 'tweet_image', maxBytes: MAX_IMAGE_BYTES },
  jpeg: { mimeType: 'image/jpeg',  mediaCategory: 'tweet_image', maxBytes: MAX_IMAGE_BYTES },
  png:  { mimeType: 'image/png',   mediaCategory: 'tweet_image', maxBytes: MAX_IMAGE_BYTES },
  webp: { mimeType: 'image/webp',  mediaCategory: 'tweet_image', maxBytes: MAX_IMAGE_BYTES },
  gif:  { mimeType: 'image/gif',   mediaCategory: 'tweet_gif',   maxBytes: MAX_GIF_BYTES   },
  mp4:  { mimeType: 'video/mp4',   mediaCategory: 'tweet_video', maxBytes: MAX_VIDEO_BYTES },
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Uploads a media file to X using the chunked upload flow.
 * Returns the media_id string for use in tweet creation.
 */
export async function uploadMedia(
  filePath: string,
  overrideCategory?: string,
): Promise<string> {
  // Resolve path and read file
  const resolvedPath = path.resolve(filePath);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`File not found: ${resolvedPath}`);
  }

  const ext = path.extname(resolvedPath).replace('.', '').toLowerCase() as SupportedExt;
  const typeInfo = EXT_MAP[ext];

  if (!typeInfo) {
    throw new Error(
      `Unsupported file type ".${ext}". Supported types: jpg, jpeg, png, webp, gif, mp4`,
    );
  }

  const fileBuffer = fs.readFileSync(resolvedPath);
  const totalBytes = fileBuffer.length;

  // Validate file size
  if (totalBytes > typeInfo.maxBytes) {
    const limitMB = typeInfo.maxBytes / (1024 * 1024);
    const fileMB  = (totalBytes / (1024 * 1024)).toFixed(1);
    throw new Error(
      `File too large: ${fileMB}MB. Maximum for ${typeInfo.mediaCategory} is ${limitMB}MB.`,
    );
  }

  const mediaCategory = (overrideCategory ?? typeInfo.mediaCategory) as
    | 'tweet_image'
    | 'tweet_gif'
    | 'tweet_video';

  console.log(`Uploading media: ${path.basename(resolvedPath)} (${(totalBytes / 1024).toFixed(1)}KB)`);

  // ── Step 1: INIT ──────────────────────────────────────────────────────────
  const initResponse = await xClient.media.initializeUpload({
    body: {
      mediaType: typeInfo.mimeType,
      totalBytes,
      mediaCategory,
    },
  });

  const mediaId: string | undefined = initResponse.data?.['media_id_string']
    ?? String(initResponse.data?.['media_id'] ?? '');

  if (!mediaId) {
    throw new Error(
      `Failed to initialize upload — no media_id in response: ${JSON.stringify(initResponse)}`,
    );
  }

  console.log(`Media upload initialized. media_id: ${mediaId}`);

  // ── Step 2: APPEND (chunked) ──────────────────────────────────────────────
  const totalChunks = Math.ceil(totalBytes / CHUNK_SIZE);

  for (let segmentIndex = 0; segmentIndex < totalChunks; segmentIndex++) {
    const start = segmentIndex * CHUNK_SIZE;
    const end   = Math.min(start + CHUNK_SIZE, totalBytes);
    const chunk = fileBuffer.subarray(start, end);
    const base64Chunk = chunk.toString('base64');

    await xClient.media.appendUpload(mediaId, {
      body: {
        segmentIndex,
        media: base64Chunk,
      },
    });

    console.log(`  Chunk ${segmentIndex + 1}/${totalChunks} uploaded`);
  }

  // ── Step 3: FINALIZE ──────────────────────────────────────────────────────
  const finalizeResponse = await xClient.media.finalizeUpload(mediaId);

  console.log(`Media upload finalized.`);

  // ── Step 4: Poll processing_info if needed ────────────────────────────────
  const processingInfo = finalizeResponse.data?.['processing_info'];

  if (processingInfo) {
    await pollUntilReady(mediaId, processingInfo);
  }

  return mediaId;
}

async function pollUntilReady(
  mediaId: string,
  initialProcessingInfo: Record<string, unknown>,
): Promise<void> {
  let processingInfo = initialProcessingInfo;

  while (true) {
    const state = processingInfo['state'] as string | undefined;

    if (state === 'succeeded') {
      console.log('Media processing succeeded.');
      return;
    }

    if (state === 'failed') {
      const error = processingInfo['error'];
      throw new Error(
        `Media processing failed: ${JSON.stringify(error ?? processingInfo)}`,
      );
    }

    // pending or in_progress — wait then poll
    const waitSecs = (processingInfo['check_after_secs'] as number | undefined) ?? 5;
    console.log(`  Media ${state ?? 'processing'} — checking again in ${waitSecs}s…`);
    await sleep(waitSecs * 1000);

    const statusResponse = await xClient.media.getUploadStatus(mediaId);
    processingInfo = (statusResponse.data?.['processing_info'] as Record<string, unknown>) ?? {};

    if (!processingInfo || Object.keys(processingInfo).length === 0) {
      // No processing_info means it's done
      console.log('Media processing complete.');
      return;
    }
  }
}
