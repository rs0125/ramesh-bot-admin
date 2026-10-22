import test from 'node:test';
import assert from 'node:assert/strict';
import { conversationPage, inboxPage, validSend } from '../src/lib/inbox';

const message = {
  id: '11111111-1111-4111-8111-111111111111:reply',
  chatId: '20000000000@s.whatsapp.net',
  text: 'Your warehouse shortlist is ready.',
  senderId: null,
  senderName: 'Ramesh',
  direction: 'outbound',
  source: 'assistant',
  mentionsBot: false,
  at: '2026-10-22T00:00:00.000Z',
  status: 'SENT',
  kind: 'text',
};

test('send input rejects arbitrary destinations, empty/oversized text and absent idempotency keys', () => {
  const body = {
    chatId: '123456@g.us',
    text: 'Hello team',
    requestId: '11111111-1111-4111-8111-111111111111',
  };
  assert.equal(validSend(body), true);
  for (const patch of [
    { chatId: 'https://example.com' },
    { chatId: 'status@broadcast' },
    { text: ' ' },
    { text: 'x'.repeat(4001) },
    { requestId: '' },
  ])
    assert.equal(validSend({ ...body, ...patch }), false);
});
test('malformed inbox responses and unbounded pages fail before reaching the browser', () => {
  assert.throws(() => inboxPage({ messages: [{ text: 'incomplete' }], nextCursor: null }));
  assert.throws(() => conversationPage({ conversations: [], nextCursor: null }));
  assert.throws(() => inboxPage({ messages: [], nextCursor: 'invalid/cursor' }));
  assert.deepEqual(inboxPage({ messages: [], nextCursor: null }), {
    messages: [],
    nextCursor: null,
  });
});

test('automated notifications are readable alongside assistant and admin replies', () => {
  const page = {
    messages: ['whatsapp', 'assistant', 'admin', 'automation'].map((source) => ({
      ...message,
      source,
    })),
    nextCursor: null,
  };
  assert.deepEqual(inboxPage(page), page);
  assert.throws(() =>
    inboxPage({ messages: [{ ...message, source: 'unknown' }], nextCursor: null }),
  );
});

test('a worker page of 25 voice messages can expand to 100 bubbles without losing its cursor', () => {
  const messages = Array.from({ length: 25 }, (_, index) => {
    const id = `11111111-1111-4111-8111-${String(index).padStart(12, '0')}`;
    return [
      {
        ...message,
        id,
        direction: 'inbound',
        source: 'whatsapp',
        senderId: message.chatId,
        senderName: 'Kavya',
        kind: 'audio',
        status: 'RECEIVED',
        text: 'a'.repeat(20000),
      },
      { ...message, id: `${id}:transcript:0`, text: 'Transcript (1/2)\n' + 'a'.repeat(15000) },
      { ...message, id: `${id}:transcript:1`, text: 'Transcript (2/2)\n' + 'a'.repeat(5000) },
      { ...message, id: `${id}:reply` },
    ];
  }).flat();
  const page = {
    messages,
    nextCursor: Buffer.from(JSON.stringify([message.at, messages[0]!.id])).toString('base64url'),
  };
  assert.equal(messages.length, 100);
  assert.deepEqual(inboxPage(page), page);
  assert.throws(() => inboxPage({ ...page, messages: [...messages, message] }));
  assert.throws(() =>
    inboxPage({ ...page, messages: [...messages.slice(0, 99), { ...message, text: null }] }),
  );
});
