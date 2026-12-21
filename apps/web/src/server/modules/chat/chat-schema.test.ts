import { createMessageSchema, messageHeartSchema, reminderDoneSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

describe('chat schemas', () => {
  it('trims the text and rejects an empty or very long message', () => {
    expect(createMessageSchema.parse({ text: '  hello  ' }).text).toBe('hello');
    expect(createMessageSchema.safeParse({ text: '   ' }).success).toBe(false);
    expect(createMessageSchema.safeParse({ text: 'a'.repeat(4_001) }).success).toBe(false);
  });

  it('is not a reminder unless it says when', () => {
    expect(createMessageSchema.parse({ text: 'hi' }).remindAt).toBeNull();
    expect(createMessageSchema.safeParse({ text: 'hi', remindAt: '2027-01-10T18:00:00.000Z' }).success).toBe(true);
    expect(createMessageSchema.safeParse({ text: 'hi', remindAt: 'soon' }).success).toBe(false);
  });

  it('cannot set the author, the band or the time', () => {
    for (const extra of [{ authorId: 'x' }, { bandId: 'x' }, { createdAt: '2027-01-10T18:00:00.000Z' }]) {
      expect(createMessageSchema.safeParse({ text: 'hi', ...extra }).success).toBe(false);
    }
  });

  it('may answer another message, by its id', () => {
    expect(createMessageSchema.parse({ text: 'hi' }).replyToId).toBeNull();
    expect(createMessageSchema.safeParse({ text: 'hi', replyToId: crypto.randomUUID() }).success).toBe(true);
    expect(createMessageSchema.safeParse({ text: 'hi', replyToId: 'the last one' }).success).toBe(false);
  });

  it('ticks a reminder with a plain true or false', () => {
    expect(reminderDoneSchema.safeParse({ done: true }).success).toBe(true);
    expect(reminderDoneSchema.safeParse({ done: 'yes' }).success).toBe(false);
    expect(reminderDoneSchema.safeParse({ done: true, userId: 'x' }).success).toBe(false);
  });

  it('puts a heart on with a plain true or false, and nothing else', () => {
    expect(messageHeartSchema.safeParse({ on: false }).success).toBe(true);
    expect(messageHeartSchema.safeParse({ on: 1 }).success).toBe(false);
    expect(messageHeartSchema.safeParse({ on: true, userId: 'x' }).success).toBe(false);
  });
});
