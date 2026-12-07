import test from 'node:test';
import assert from 'node:assert/strict';
import type { PrismaClient } from '../src/generated/prisma/client';
import { createPrismaChapterStore } from '../src/services/chapter.store';
import { createChapterService } from '../src/services/chapter.service';

function fixture(fail = false) {
  const date = new Date('2026-11-06T00:00:00Z');
  let state: Record<string, any[]> = {
    chapter: [{ id: 'target', storyId: 'parent', updatedAt: date }, { id: 'other', storyId: 'parent', updatedAt: date }],
    bookmark: [{ chapterId: 'target' }, { chapterId: 'other' }],
    readingHistory: [{ chapterId: 'target' }, { chapterId: 'other' }],
    readingProgress: [{ chapterId: 'target' }, { chapterId: 'other' }],
    chapterPage: [{ chapterId: 'target' }, { chapterId: 'other' }],
    coinTransaction: [{ description: 'retained' }], favorite: [{ storyId: 'parent' }],
  };
  const original = structuredClone(state);
  const locks: unknown[] = [];
  let touched = false;
  const tx: any = {
    $queryRaw: async (_sql: TemplateStringsArray, ...args: unknown[]) => { locks.push(...args); return []; },
    user: { findFirst: async () => ({ id: 'admin' }) },
    story: { findUnique: async () => ({ id: 'parent', type: 'COMIC', publishStatus: 'PUBLISHED' }), update: async () => { touched = true; } },
    chapter: {
      findUnique: async ({ where }: any) => state.chapter!.find(row => row.id === where.id) ?? null,
      delete: async ({ where }: any) => { assert.equal(where.id, 'target'); if (fail) throw Error('simulated failure'); state.chapter = state.chapter!.filter(row => row.id !== where.id); },
    },
  };
  for (const model of ['bookmark', 'readingHistory', 'readingProgress', 'chapterPage']) tx[model] = {
    deleteMany: async ({ where }: any) => { assert.deepEqual(where, { chapterId: 'target' }); state[model] = state[model]!.filter(row => row.chapterId !== where.chapterId); },
  };
  const client = { $transaction: async (work: any, options: any) => {
    assert.equal(options.isolationLevel, 'Serializable');
    const before = structuredClone(state);
    try { return await work(tx); } catch (error) { state = before; throw error; }
  } } as unknown as PrismaClient;
  return { service: createChapterService(createPrismaChapterStore(() => client)), state: () => state, original, locks, touched: () => touched, date };
}
test('chapter delete cleans only dependent rows in a parent-first locked transaction, retaining other chapters and ledger', async () => {
  const f = fixture();
  await f.service.remove('admin', 'target', f.date.toISOString());
  assert.deepEqual(f.locks, ['parent', 'target']);
  assert(f.touched());
  for (const model of ['bookmark', 'readingHistory', 'readingProgress', 'chapterPage']) assert.deepEqual(f.state()[model], [{ chapterId: 'other' }]);
  assert.deepEqual(f.state().chapter, [f.original.chapter![1]]);
  assert.deepEqual(f.state().coinTransaction, f.original.coinTransaction);
  assert.deepEqual(f.state().favorite, f.original.favorite);
});
test('chapter delete failure rolls back every prior cleanup', async () => {
  const f = fixture(true);
  await assert.rejects(f.service.remove('admin', 'target', f.date.toISOString()));
  assert.deepEqual(f.state(), f.original);
  assert(!f.touched());
});
