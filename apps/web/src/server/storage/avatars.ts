import { del, put } from '@vercel/blob';

import { ApiError } from '@/server/http/errors';

const MAX_BYTES = 2 * 1024 * 1024;

const TYPES = [
  { mime: 'image/jpeg', extension: 'jpg', matches: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/png', extension: 'png', matches: (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    mime: 'image/webp',
    extension: 'webp',
    // "RIFF", four size bytes, then "WEBP".
    matches: (b: Uint8Array) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
] as const;

/** Reads the body, and stops reading the moment it grows past the limit. */
async function readBody(request: Request): Promise<Uint8Array> {
  if (!request.body) throw new ApiError(400, 'empty_body', 'Send the picture as the request body.');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new ApiError(413, 'payload_too_large', 'The picture must be 2 MB or smaller.');
    }
    chunks.push(value);
  }
  if (size === 0) throw new ApiError(400, 'empty_body', 'Send the picture as the request body.');
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

/**
 * Stores a picture and returns its public address. The type comes from the bytes,
 * never from what the caller claims, and the name is ours, never theirs.
 */
export async function storeAvatar(request: Request, folder: 'users' | 'bands', ownerId: string): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new ApiError(503, 'storage_unavailable', 'Picture storage is not set up.');
  }
  const bytes = await readBody(request);
  const type = TYPES.find((candidate) => candidate.matches(bytes));
  if (!type) throw new ApiError(415, 'unsupported_media_type', 'Use a JPEG, PNG or WebP picture.');

  const blob = await put(`avatars/${folder}/${ownerId}.${type.extension}`, Buffer.from(bytes), {
    access: 'public',
    addRandomSuffix: true,
    contentType: type.mime,
  });
  return blob.url;
}

/** Best effort: an orphaned old picture costs a few kilobytes, a failed request would cost the person their upload. */
export async function removeAvatar(url: string | null): Promise<void> {
  if (!url || !process.env.BLOB_READ_WRITE_TOKEN) return;
  try {
    await del(url);
  } catch (error) {
    console.error(JSON.stringify({ message: 'Could not delete an old picture.', error: String(error) }));
  }
}
