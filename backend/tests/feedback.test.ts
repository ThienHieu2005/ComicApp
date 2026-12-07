import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { createAuthService } from '../src/services/auth.service';
import { createRatingService } from '../src/services/rating.service';
import { createCommentService } from '../src/services/comment.service';
import { createRatingRouter } from '../src/routes/rating.routes';
import { createCommentRouter } from '../src/routes/comment.routes';
import { errorHandler, notFoundHandler } from '../src/middlewares/error-handler';
import { hashPassword } from '../src/utils/password';
import { MemoryAuthStore } from './helpers/memory-auth.store';
import { MemoryFeedbackStore } from './helpers/memory-feedback.store';

process.env.JWT_SECRET = randomBytes(48).toString('hex');
const story = '10000000-0000-4000-8000-000000000001';
const otherStory = '10000000-0000-4000-8000-000000000002';
const draft = '10000000-0000-4000-8000-000000000003';
const absent = '20000000-0000-4000-8000-000000000001';
const ratings = (id = story) => `/api/stories/${id}/ratings`;
const myRating = (id = story) => `/api/stories/${id}/my-rating`;
const comments = (id = story) => `/api/stories/${id}/comments`;
const comment = (id: string) => `/api/comments/${id}`;
const moderate = (id: string) => `/api/admin/comments/${id}/moderate`;

async function setup() {
  const authStore = new MemoryAuthStore(); const auth = createAuthService(authStore);
  const tokens: Record<string, string> = {}; const ids: Record<string, string> = {};
  const passwordHash = await hashPassword('Test-password-123');
  for (const name of ['user', 'other', 'admin']) {
    const u = await authStore.createUser({ username: name, email: `${name}@example.test`, passwordHash, displayName: `Display ${name}` });
    if (name === 'admin') u.role = 'ADMIN'; ids[name] = u.id;
    tokens[name] = (await auth.login(u.email, 'Test-password-123')).accessToken;
  }
  const store = new MemoryFeedbackStore(authStore);
  for (const id of [story, otherStory, draft]) store.stories.set(id, { id, publishStatus: id === draft ? 'DRAFT' : 'PUBLISHED' });
  const ratingService = createRatingService(store); const commentService = createCommentService(store);
  const app = express(); app.use(express.json({ limit: '16kb' }));
  app.use(createRatingRouter(ratingService, auth)); app.use(createCommentRouter(commentService, auth));
  app.use(notFoundHandler); app.use(errorHandler);
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  const address = server.address(); assert(address && typeof address !== 'string');
  const request = async (path: string, method = 'GET', body?: unknown, actor = 'guest') => {
    const res = await fetch(`http://127.0.0.1:${address.port}${path}`, { method,
      headers: { ...(tokens[actor] ? { Authorization: `Bearer ${tokens[actor]}` } : {}), ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, body: await res.json(), cache: res.headers.get('cache-control'), retry: res.headers.get('retry-after') };
  };
  const create = async (content = 'Test comment', parentId?: string, actor = 'user', storyId = story) => {
    const r = await request(comments(storyId), 'POST', { content, score: 4, ...(parentId ? { parentId } : {}) }, actor); assert.equal(r.status, 201); return r.body.data;
  };
  return { store, authStore, ids, request, create, ratingService, commentService,
    close: () => new Promise<void>((resolve, reject) => { server.close((e) => e ? reject(e) : resolve()); server.closeAllConnections(); }) };
}
type Fixture = Awaited<ReturnType<typeof setup>>;
async function fixture(run: (s: Fixture) => Promise<void>) { const s = await setup(); try { await run(s); } finally { await s.close(); } }


for (const score of [1, 2, 3, 4, 5]) test(`rated comment accepts ${score} and includes public score`, () => fixture(async ({ request, store }) => {
  const r = await request(comments(), 'POST', { score, content: '  Good story  ' }, 'user');
  assert.equal(r.status, 201); assert.equal(r.body.data.score, score); assert.equal(r.body.data.content, 'Good story');
  assert.equal(store.commentRows.length, 1); assert.equal(store.ratingRows.length, 0);
  assert.equal((await request(ratings())).body.summary.averageScore, score);
}));
for (const score of [undefined, null, 0, 6, 2.5, '5']) test(`invalid or missing score rejected: ${score}`, () => fixture(async ({ request, store }) => {
  assert.equal((await request(comments(), 'POST', { score, content: 'Comment' }, 'user')).status, 400);
  assert.equal(store.commentRows.length, 0);
}));
for (const content of ['', '  ', '<script>x</script>', 'x'.repeat(3001), '\u200b']) test(`invalid comment text: ${content.length}`, () => fixture(async ({ request, store }) => {
  assert.equal((await request(comments(), 'POST', { score: 5, content }, 'user')).status, 400);
  assert.equal(store.commentRows.length, 0);
}));
test('multiple comments by same user retain independent scores, content and IDs', () => fixture(async ({ request, store }) => {
  const r = await Promise.all([2, 5].map(score => request(comments(), 'POST', { score, content: `Score ${score}` }, 'user')));
  assert.deepEqual(r.map(x => x.status), [201, 201]); assert.notEqual(r[0].body.data.id, r[1].body.data.id);
  assert.equal(store.commentRows.length, 2);
  assert.equal((await request(ratings())).body.summary.averageScore, 3.5);
}));
test('all edit/delete routes deny even owner and retain existing data', () => fixture(async ({ request, create, store, commentService, ids, ratingService }) => {
  const root = await create(); const before = structuredClone(store.commentRows);
  for (const actor of ['user', 'other', 'admin']) {
    assert.equal((await request(comment(root.id), 'PATCH', { content: 'Replace' }, actor)).status, 403);
    assert.equal((await request(comment(root.id), 'DELETE', undefined, actor)).status, 403);
    assert.equal((await request(myRating(), 'PUT', { score: 3 }, actor)).status, 403);
    assert.equal((await request(myRating(), 'DELETE', undefined, actor)).status, 403);
  }
  await assert.rejects(commentService.edit(ids.user, root.id, 'changed'));
  await assert.rejects(commentService.remove(ids.user, root.id));
  await assert.rejects(ratingService.save(ids.user, story, { score: 5 }));
  assert.deepEqual(store.commentRows, before);
}));
test('moderation hides thread and its scores, restores without deleting', () => fixture(async ({ request, create, store }) => {
  const root = await create(); await create('Reply', root.id, 'other');
  assert.equal((await request(ratings())).body.summary.totalRatings, 1);
  assert.equal((await request(moderate(root.id), 'PATCH', { status: 'HIDDEN' }, 'user')).status, 403);
  assert.equal((await request(moderate(root.id), 'PATCH', { status: 'HIDDEN' }, 'admin')).status, 200);
  assert.equal((await request(ratings())).body.summary.totalRatings, 0);
  assert.deepEqual((await request(comments())).body.data, []);
  assert.equal((await request(moderate(root.id), 'PATCH', { status: 'VISIBLE' }, 'admin')).status, 200);
  assert.equal((await request(ratings())).body.summary.totalRatings, 1); assert.equal(store.commentRows.length, 2);
}));
test('legacy comments stay visible without invented score; legacy ratings remain in summary', () => fixture(async ({ create, store, request, ids }) => {
  const root = await create(); store.commentRows[0].score = null;
  await store.transaction(story, 'write', tx => tx.saveRating(ids.user, story, { score: 5, reviewText: 'Legacy' }));
  const list = await request(comments()); assert.equal(list.body.data[0].id, root.id); assert.equal(list.body.data[0].score, null);
  assert.equal((await request(ratings())).body.summary.totalRatings, 1);
}));
test('reply scope, depth and hidden threads remain protected', () => fixture(async ({ request, create }) => {
  const root = await create(); const reply = await create('Reply', root.id);
  assert.equal((await request(comments(otherStory), 'POST', { content: 'wrong', score: 5, parentId: root.id }, 'user')).status, 404);
  assert.equal((await request(comments(), 'POST', { content: 'deep', score: 5, parentId: reply.id }, 'user')).status, 400);
}));
test('auth, ban, draft and input protections remain enforced', () => fixture(async ({ request, authStore, ids }) => {
  assert.equal((await request(comments(), 'POST', { score: 5, content: 'Guest' })).status, 401);
  assert.equal((await request(comments(draft), 'POST', { score: 5, content: 'Draft' }, 'user')).status, 404);
  assert.equal((await request(comments(), 'POST', { score: 5, content: 'Forged', userId: ids.admin }, 'user')).status, 400);
  assert.equal((await request(comments() + '?page=0')).status, 400);
  authStore.users.get(ids.user)!.status = 'BANNED';
  assert.equal((await request(comments(), 'POST', { score: 5, content: 'Banned' }, 'user')).status, 401);
}));
test('rate limiting applies to repeated rated comments', () => fixture(async ({ request }) => {
  for (let i=0;i<10;i++) assert.equal((await request(comments(), 'POST', { score: 4, content: `Comment ${i}` }, 'user')).status, 201);
  assert.equal((await request(comments(), 'POST', { score: 4, content: 'Too fast' }, 'user')).status, 429);
}));
test('failed transaction rolls back score and content together without leaking details', () => fixture(async ({ request, store }) => {
  store.failCommits = 1;
  const r = await request(comments(), 'POST', { score: 4, content: 'Rollback' }, 'user');
  assert.equal(r.status, 500); assert.equal(store.commentRows.length, 0); assert(!JSON.stringify(r.body).includes('PRIVATE'));
}));
test('public responses never expose account secrets', () => fixture(async ({ request, create }) => {
  await create(); for (const url of [ratings(), comments()]) {
    const output = JSON.stringify((await request(url)).body);
    for (const field of ['passwordHash', 'email', 'userId', 'accessToken', 'refreshToken']) assert(!output.includes(`"${field}"`));
  }
}));

test('replies need no score and never change story rating, even from an older client', () => fixture(async ({ request, create, store }) => {
  const root = await create();
  for (const extra of [{}, { score: 1 }]) {
    const reply = await request(comments(), 'POST', { content: 'Reply only', parentId: root.id, ...extra }, 'user');
    assert.equal(reply.status, 201); assert.equal(reply.body.data.score, null);
  }
  const summary = (await request(ratings())).body.summary;
  assert.equal(summary.totalRatings, 1); assert.equal(summary.averageScore, 4);
  assert.equal(store.commentRows.length, 3);
}));
