import { APPEARANCE_KEY, createAppearanceSettings } from '../src/stores/appearance';
import { deferred } from './fixtures';

function memory(initial: string | null = null) {
  let value = initial;
  return {
    getItem: jest.fn(async () => value),
    setItem: jest.fn(async (_key: string, next: string) => {
      value = next;
    }),
  };
}
test('appearance defaults to dark without writing any settings on first launch', async () => {
  const disk = memory(),
    settings = createAppearanceSettings(disk);
  await Promise.all([settings.hydrate(), settings.hydrate()]);
  expect(settings.store.getState()).toEqual({ mode: 'dark', hydrated: true, notice: null });
  expect(disk.getItem).toHaveBeenCalledTimes(1);
  expect(disk.getItem).toHaveBeenCalledWith(APPEARANCE_KEY);
  expect(disk.setItem).not.toHaveBeenCalled();
});
test('light mode survives restarting the store and uses only its own storage key', async () => {
  const disk = memory(),
    first = createAppearanceSettings(disk);
  await first.hydrate();
  first.setMode('light');
  await first.flush();
  const restarted = createAppearanceSettings(disk);
  await restarted.hydrate();
  expect(restarted.store.getState().mode).toBe('light');
  expect(disk.setItem).toHaveBeenCalledWith(
    APPEARANCE_KEY,
    JSON.stringify({ version: 1, mode: 'light' }),
  );
  expect(disk.setItem).toHaveBeenCalledTimes(1);
});
test.each(['broken-json', '{"version":1,"mode":"unknown"}', '{"version":2,"mode":"light"}'])(
  'invalid saved preference falls back without overwriting storage: %s',
  async (raw) => {
    const disk = memory(raw),
      settings = createAppearanceSettings(disk);
    await settings.hydrate();
    expect(settings.store.getState()).toMatchObject({ mode: 'dark', hydrated: true });
    expect(settings.store.getState().notice).toBeTruthy();
    expect(disk.setItem).not.toHaveBeenCalled();
  },
);
test('storage failure keeps the visible selection and permits a later save', async () => {
  const disk = memory(),
    settings = createAppearanceSettings(disk);
  await settings.hydrate();
  disk.setItem.mockRejectedValueOnce(new Error('Storage unavailable'));
  settings.setMode('light');
  await settings.flush();
  expect(settings.store.getState().mode).toBe('light');
  expect(settings.store.getState().notice).toBeTruthy();
  settings.setMode('light');
  await settings.flush();
  expect(settings.store.getState().notice).toBeNull();
});
test('rapid switches are saved in order so a slow write cannot restore an older preference', async () => {
  const disk = memory(),
    gate = deferred<void>(),
    settings = createAppearanceSettings(disk);
  await settings.hydrate();
  disk.setItem.mockImplementationOnce(() => gate.promise);
  settings.setMode('light');
  settings.setMode('dark');
  await Promise.resolve();
  expect(disk.setItem).toHaveBeenCalledTimes(1);
  expect(settings.store.getState().mode).toBe('dark');
  gate.resolve();
  await settings.flush();
  expect(disk.setItem.mock.calls.map(([key, value]) => [key, JSON.parse(value).mode])).toEqual([
    [APPEARANCE_KEY, 'light'],
    [APPEARANCE_KEY, 'dark'],
  ]);
});
test('selection is disabled while hydration is pending', async () => {
  const gate = deferred<string | null>(),
    disk = memory();
  disk.getItem.mockImplementationOnce(() => gate.promise);
  const settings = createAppearanceSettings(disk),
    ready = settings.hydrate();
  settings.setMode('light');
  gate.resolve(JSON.stringify({ version: 1, mode: 'dark' }));
  await ready;
  expect(settings.store.getState().mode).toBe('dark');
  expect(disk.setItem).not.toHaveBeenCalled();
});
test('a hung storage read times out and allows the user to select a theme', async () => {
  jest.useFakeTimers();
  try {
    const disk = memory();
    disk.getItem.mockImplementationOnce(() => new Promise(() => {}));
    const settings = createAppearanceSettings(disk),
      ready = settings.hydrate();
    await jest.advanceTimersByTimeAsync(4000);
    await ready;
    expect(settings.store.getState().hydrated).toBe(true);
    settings.setMode('light');
    expect(settings.store.getState().mode).toBe('light');
    await settings.flush();
  } finally {
    jest.useRealTimers();
  }
});
