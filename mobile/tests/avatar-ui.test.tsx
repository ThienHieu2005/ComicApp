import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as picker from 'expo-image-picker';
import { AvatarEditor } from '../src/features/auth/AvatarEditor';
import { api, authSession } from '../src/services/runtime';
import { feedbackApi } from '../src/features/feedback/api';
import { user } from './fixtures';
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('../src/services/runtime', () => ({
  api: { post: jest.fn() },
  authSession: {
    store: jest
      .requireActual('zustand/vanilla')
      .createStore(() => ({ status: 'guest', user: null, notice: null })),
    generation: jest.fn(() => 0),
  },
}));
jest.mock('../src/features/feedback/api', () => ({ feedbackApi: { updateProfile: jest.fn() } }));
const image = {
  uri: 'file:///avatar.png',
  width: 100,
  height: 100,
  mimeType: 'image/png',
  fileSize: 100,
};
const pick = jest.mocked(picker);
function open() {
  const close = jest.fn();
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { gcTime: 0 }, mutations: { retry: false, gcTime: 0 } },
        })
      }
    >
      <AvatarEditor onClose={close} />
    </QueryClientProvider>,
  );
  return close;
}
beforeEach(() => {
  jest.clearAllMocks();
  authSession.store.setState({ status: 'authenticated', user, notice: null });
  pick.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [image] });
  jest.mocked(api.post).mockResolvedValue({
    data: { success: true, data: { secureUrl: 'https://example.test/avatar.png' } },
  });
  jest
    .mocked(feedbackApi.updateProfile)
    .mockResolvedValue({ ...user, status: 'ACTIVE', avatarUrl: 'https://example.test/avatar.png' });
});
test('selection previews locally; only explicit save uploads and updates own profile', async () => {
  const close = open();
  fireEvent.press(screen.getByLabelText('Chọn từ thư viện ảnh'));
  await screen.findByLabelText('Ảnh đại diện xem trước');
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Lưu ảnh đại diện'));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  expect(api.post).toHaveBeenCalledTimes(1);
  expect(feedbackApi.updateProfile).toHaveBeenCalledWith(
    { avatarUrl: 'https://example.test/avatar.png' },
    expect.anything(),
  );
});
test('cancelled picker never uploads', async () => {
  pick.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
  open();
  fireEvent.press(screen.getByLabelText('Chọn từ thư viện ảnh'));
  await waitFor(() => expect(pick.launchImageLibraryAsync).toHaveBeenCalled());
  expect(screen.queryByText('Lưu ảnh đại diện')).toBeNull();
  expect(api.post).not.toHaveBeenCalled();
});
test('denied camera permission explains the issue without launching camera', async () => {
  pick.requestCameraPermissionsAsync.mockResolvedValue({ granted: false } as Awaited<
    ReturnType<typeof picker.requestCameraPermissionsAsync>
  >);
  open();
  fireEvent.press(screen.getByLabelText('Chụp một tấm ảnh'));
  await screen.findByText(/Cho phép truy cập camera/);
  expect(pick.launchCameraAsync).not.toHaveBeenCalled();
});
test('oversized image is rejected before upload', async () => {
  pick.launchImageLibraryAsync.mockResolvedValue({
    canceled: false,
    assets: [{ ...image, fileSize: 6 * 1024 * 1024 }],
  });
  open();
  fireEvent.press(screen.getByLabelText('Chọn từ thư viện ảnh'));
  await screen.findByText('Vui lòng chọn ảnh nhỏ hơn 5 MB.');
  expect(api.post).not.toHaveBeenCalled();
});
test('profile save retry reuses uploaded image', async () => {
  jest.mocked(feedbackApi.updateProfile).mockRejectedValueOnce(new Error('failed'));
  open();
  fireEvent.press(screen.getByLabelText('Chọn từ thư viện ảnh'));
  await screen.findByLabelText('Ảnh đại diện xem trước');
  fireEvent.press(screen.getByText('Lưu ảnh đại diện'));
  await waitFor(() => expect(feedbackApi.updateProfile).toHaveBeenCalledTimes(1));
  await screen.findByRole('alert');
  fireEvent.press(screen.getByText('Lưu ảnh đại diện'));
  await waitFor(() => expect(feedbackApi.updateProfile).toHaveBeenCalledTimes(2));
  expect(api.post).toHaveBeenCalledTimes(1);
});
