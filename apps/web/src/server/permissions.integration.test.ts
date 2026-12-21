import { randomUUID } from 'node:crypto';

import { beforeAll, describe, expect, it } from 'vitest';

/*
 * These tests run against a real Postgres, because what they prove (who may see and change what, and that
 * chat changes are numbered without gaps) is decided by SQL. They are skipped unless TEST_DATABASE_URL is set.
 *
 * Point it at a throwaway Neon branch, never at the real database. Every run writes its own uniquely named
 * users and bands and leaves them behind, so the branch can simply be reset.
 *
 *   PowerShell:  $env:TEST_DATABASE_URL = "<test branch connection string>"; npm run test:integration -w web
 */
const url = process.env.TEST_DATABASE_URL;
if (url && url === process.env.DATABASE_URL) throw new Error('TEST_DATABASE_URL must not be the real DATABASE_URL.');

type Modules = {
  db: typeof import('@/server/db/client').db;
  schema: typeof import('@/server/db/schema');
  songs: typeof import('@/server/modules/songs/service');
  chat: typeof import('@/server/modules/chat/service');
  members: typeof import('@/server/modules/members/service');
};
let m: Modules;

const song = { title: 'Test song', genre: 'Rock', status: 'idea' as const, durationSeconds: 120, key: 'Em', bpm: null, tuning: 'Standard', lyrics: '', notes: '' };

async function person(name: string) {
  const [user] = await m.db.insert(m.schema.users).values({ authId: `test:${randomUUID()}`, name }).returning({ id: m.schema.users.id });
  return { id: user!.id };
}

async function band(owner: { id: string }, others: { actor: { id: string }; role: 'admin' | 'member' }[]) {
  const [created] = await m.db.insert(m.schema.bands).values({ name: `Test ${randomUUID().slice(0, 8)}`, color: '#9d6bff' }).returning({ id: m.schema.bands.id });
  const id = created!.id;
  await m.db.insert(m.schema.bandMembers).values([
    { bandId: id, userId: owner.id, role: 'owner' as const },
    ...others.map(({ actor, role }) => ({ bandId: id, userId: actor.id, role })),
  ]);
  return id;
}

const status = async (promise: Promise<unknown>) => {
  try {
    await promise;
    return 200;
  } catch (error) {
    return (error as { status?: number }).status ?? 500;
  }
};

describe.skipIf(!url)('against a real database', () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.AUTH_MODE = 'dev';
    process.env.DEV_AUTH_ID = 'integration-tests';
    m = {
      db: (await import('@/server/db/client')).db,
      schema: await import('@/server/db/schema'),
      songs: await import('@/server/modules/songs/service'),
      chat: await import('@/server/modules/chat/service'),
      members: await import('@/server/modules/members/service'),
    };
  });

  it('treats a band you are not in exactly like a band that does not exist', async () => {
    const owner = await person('Owner');
    const stranger = await person('Stranger');
    const bandId = await band(owner, []);
    expect(await status(m.songs.listSongs(stranger, bandId))).toBe(404);
    expect(await status(m.chat.listMessages(stranger, bandId, {}))).toBe(404);
    expect(await status(m.songs.listSongs(stranger, randomUUID()))).toBe(404);
  });

  it('lets members write songs but only owners and admins delete them', async () => {
    const owner = await person('Owner');
    const admin = await person('Admin');
    const member = await person('Member');
    const bandId = await band(owner, [{ actor: admin, role: 'admin' }, { actor: member, role: 'member' }]);
    const created = await m.songs.createSong(member, bandId, song);
    expect(await status(m.songs.deleteSong(member, bandId, created.song.id))).toBe(403);
    expect(await status(m.songs.deleteSong(admin, bandId, created.song.id))).toBe(200);
  });

  it('numbers chat changes so a device that syncs after a cursor gets exactly what is new', async () => {
    const owner = await person('Owner');
    const bandId = await band(owner, []);
    const first = await m.chat.sendMessage(owner, bandId, { text: 'one', remindAt: null, replyToId: null, poll: null });
    const start = await m.chat.listMessages(owner, bandId, {});
    const second = await m.chat.sendMessage(owner, bandId, { text: 'two', remindAt: null, replyToId: null, poll: null });
    await m.chat.deleteMessage(owner, bandId, first.message.id);

    const changes = await m.chat.listMessages(owner, bandId, { after: start.cursor });
    expect(changes.messages.map((message) => message.id).sort()).toEqual([first.message.id, second.message.id].sort());
    expect(changes.messages.find((message) => message.id === first.message.id)?.deletedAt).not.toBeNull();
    const seqs = changes.messages.map((message) => message.seq);
    expect(new Set(seqs).size).toBe(seqs.length);
    expect(Math.min(...seqs)).toBeGreaterThan(start.cursor);
  });

  it('sending the same message id twice is one message', async () => {
    const owner = await person('Owner');
    const bandId = await band(owner, []);
    const id = randomUUID();
    const input = { text: 'once', remindAt: null, replyToId: null, poll: null };
    const a = await m.chat.sendMessage(owner, bandId, input, id);
    const b = await m.chat.sendMessage(owner, bandId, input, id);
    expect(a.created).toBe(true);
    expect(b.created).toBe(false);
  });

  it('keeps one vote per person on a single-answer poll', async () => {
    const owner = await person('Owner');
    const member = await person('Member');
    const bandId = await band(owner, [{ actor: member, role: 'member' }]);
    const { message } = await m.chat.sendMessage(owner, bandId, { text: 'Day?', remindAt: null, replyToId: null, poll: { options: ['Fri', 'Sat'], multiple: false } });
    const [fri, sat] = message.poll!.options;
    await m.chat.votePoll(member, bandId, message.id, [fri!.id]);
    const after = await m.chat.votePoll(member, bandId, message.id, [sat!.id]);
    expect(after.poll!.options.map((option) => option.voters.length)).toEqual([0, 1]);
    expect(await status(m.chat.votePoll(member, bandId, message.id, [fri!.id, sat!.id]))).toBe(422);
  });

  it('hands the band to another member, and only the owner can', async () => {
    const owner = await person('Owner');
    const member = await person('Member');
    const bandId = await band(owner, [{ actor: member, role: 'member' }]);
    expect(await status(m.members.transferOwnership(member, bandId, { userId: member.id }))).toBe(403);
    await m.members.transferOwnership(owner, bandId, { userId: member.id });
    // The old owner is now an admin, so they can no longer hand it over again.
    expect(await status(m.members.transferOwnership(owner, bandId, { userId: owner.id }))).toBe(403);
    await m.members.transferOwnership(member, bandId, { userId: owner.id });
  });
});
