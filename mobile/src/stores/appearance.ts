import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore } from 'zustand/vanilla';

export type AppThemeMode = 'light' | 'dark';
export const APPEARANCE_KEY = 'webnovel.appearance.v1';
type Storage = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;
const valid = (value: unknown): value is AppThemeMode => value === 'light' || value === 'dark';

export function createAppearanceSettings(storage: Storage = AsyncStorage) {
  const store = createStore<{ mode: AppThemeMode; hydrated: boolean; notice: string | null }>(
    () => ({ mode: 'dark', hydrated: false, notice: null }),
  );
  let hydration: Promise<void> | undefined;
  let queue = Promise.resolve();
  function hydrate() {
    return (hydration ??= (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const raw = await Promise.race([
          storage.getItem(APPEARANCE_KEY),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('Storage timeout')), 4000);
          }),
        ]);
        if (raw != null) {
          const data = JSON.parse(raw);
          if (data?.version !== 1 || !valid(data.mode)) throw new Error('Invalid appearance');
          store.setState({ mode: data.mode });
        }
      } catch {
        store.setState({ notice: 'Chưa đọc được giao diện đã lưu. Bạn có thể chọn lại bên dưới.' });
      } finally {
        clearTimeout(timer);
        store.setState({ hydrated: true });
      }
    })());
  }
  function setMode(mode: AppThemeMode) {
    if (!valid(mode) || !store.getState().hydrated) return;
    store.setState({ mode });
    queue = queue.then(async () => {
      try {
        await storage.setItem(APPEARANCE_KEY, JSON.stringify({ version: 1, mode }));
        store.setState({ notice: null });
      } catch {
        store.setState({
          notice: 'Giao diện đã đổi nhưng chưa lưu được trên máy. Hãy chọn lại để thử lưu.',
        });
      }
    });
  }
  return { store, hydrate, setMode, flush: () => queue };
}
export const appearanceSettings = createAppearanceSettings();
