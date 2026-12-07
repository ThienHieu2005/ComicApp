import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { renderRouter, screen, fireEvent, waitFor, act } from 'expo-router/testing-library';
import { Text } from 'react-native';
import Feedback from '../src/app/feedback/[id]';
import Profile from '../src/app/(tabs)/profile';
import { feedbackApi } from '../src/features/feedback/api';
import { authSession } from '../src/services/runtime';
import { ApiError } from '../src/lib/errors';
import { user, deferred } from './fixtures';
import { novel } from './catalog-fixtures';
import { comment, reply, thread, rating, ratingPage, feedbackPage } from './feedback-fixtures';
jest.mock('../src/services/runtime', () => {
  const store = jest
    .requireActual('zustand/vanilla')
    .createStore(() => ({ status: 'guest', user: null, notice: null }));
  return {
    api: jest.requireActual('axios').default.create(),
    authSession: { store, generation: jest.fn(() => 0), logout: jest.fn() },
  };
});
jest.mock('../src/features/feedback/api', () => ({
  ...jest.requireActual('../src/features/feedback/api'),
  feedbackApi: {
    ratings: jest.fn(),
    comments: jest.fn(),
    replies: jest.fn(),
    saveRating: jest.fn(),
    removeRating: jest.fn(),
    createComment: jest.fn(),
    editComment: jest.fn(),
    removeComment: jest.fn(),
    me: jest.fn(),
    updateProfile: jest.fn(),
  },
}));
const api = jest.mocked(feedbackApi);
function Login() {
  return <Text>Đích đăng nhập</Text>;
}
function open(url = `/feedback/${novel.id}`) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  function Layout() {
    return (
      <QueryClientProvider client={client}>
        <Stack screenOptions={{ headerShown: false }} />
      </QueryClientProvider>
    );
  }
  renderRouter(
    {
      _layout: Layout,
      'feedback/[id]': Feedback,
      profile: Profile,
      login: Login,
      'story/[id]': Login,
    },
    { initialUrl: url },
  );
  return client;
}
function login() {
  authSession.store.setState({ status: 'authenticated', user, notice: null });
}
beforeEach(() => {
  jest.clearAllMocks();
  authSession.store.setState({ status: 'guest', user: null, notice: null });
  api.ratings.mockImplementation(async (_id, _page, _signal, limit) =>
    ratingPage(limit === 100 ? [] : [rating]),
  );
  api.comments.mockResolvedValue(feedbackPage([thread]));
  api.replies.mockResolvedValue(feedbackPage([reply]));
  api.saveRating.mockResolvedValue(rating);
  api.removeRating.mockResolvedValue({ removed: true });
  api.createComment.mockResolvedValue(comment);
  api.editComment.mockResolvedValue(comment);
  api.removeComment.mockResolvedValue({ removed: true });
  api.me.mockResolvedValue({ ...user, status: 'ACTIVE' });
  api.updateProfile.mockResolvedValue({
    ...user,
    status: 'ACTIVE',
    displayName: 'Tên mới',
    updatedAt: '2026-10-18T00:00:00Z',
  });
});
test('guest sees legacy and rated comments but cannot submit', async () => {
  open();
  expect(await screen.findByText('4.00 / 5')).toBeVisible();
  expect(await screen.findByText(reply.content)).toBeVisible();
  expect(screen.queryByLabelText('Viết bình luận và đánh giá')).toBeNull();
  expect(screen.queryByText('Sửa bình luận')).toBeNull();
  expect(screen.queryByText('Xóa đánh giá của tôi')).toBeNull();
});
test('guest goes to login without making a write request', async () => {
  open();
  fireEvent.press(await screen.findByLabelText('Đăng nhập để đánh giá'));
  await waitFor(() => expect(screen).toHavePathname('/login'));
  expect(api.createComment).not.toHaveBeenCalled();
});
test('invalid story UUID never fetches feedback', () => {
  open('/feedback/invalid');
  expect(screen.getByText('Liên kết truyện không hợp lệ.')).toBeVisible();
  expect(api.comments).not.toHaveBeenCalled();
});
function openComposer() {
  authSession.store.setState({ status: 'authenticated', user, notice: null });
  open();
  fireEvent.press(screen.getByLabelText('Viết bình luận và đánh giá'));
}
test('single sheet requires both stars and content before submitting', () => {
  openComposer();
  fireEvent.changeText(screen.getByLabelText('Nội dung bình luận'), 'Nội dung');
  fireEvent.press(screen.getByLabelText('Gửi bình luận'));
  expect(api.createComment).not.toHaveBeenCalled();
  expect(
    screen.getByText('Chọn từ 1–5 sao và nhập bình luận từ 1–3.000 ký tự hợp lệ.'),
  ).toBeVisible();
});
test('rated comment submits score/content in one request and closes sheet', async () => {
  openComposer();
  fireEvent.press(screen.getByLabelText('5 sao'));
  fireEvent.changeText(screen.getByLabelText('Nội dung bình luận'), 'Dòng một\nDòng hai');
  fireEvent.press(screen.getByLabelText('Gửi bình luận'));
  await waitFor(() =>
    expect(api.createComment).toHaveBeenCalledWith(
      novel.id,
      { score: 5, content: 'Dòng một\nDòng hai' },
      expect.anything(),
    ),
  );
  await waitFor(() => expect(screen.queryByLabelText('Nội dung bình luận')).toBeNull());
  expect(api.saveRating).not.toHaveBeenCalled();
});
test('same user can submit another independent scored comment', async () => {
  openComposer();
  fireEvent.press(screen.getByLabelText('2 sao'));
  fireEvent.changeText(screen.getByLabelText('Nội dung bình luận'), 'Lần một');
  fireEvent.press(screen.getByLabelText('Gửi bình luận'));
  await waitFor(() => expect(screen.queryByLabelText('Nội dung bình luận')).toBeNull());
  fireEvent.press(screen.getByLabelText('Viết bình luận và đánh giá'));
  fireEvent.press(screen.getByLabelText('4 sao'));
  fireEvent.changeText(screen.getByLabelText('Nội dung bình luận'), 'Lần hai');
  fireEvent.press(screen.getByLabelText('Gửi bình luận'));
  await waitFor(() => expect(api.createComment).toHaveBeenCalledTimes(2));
});
test('pending submission ignores duplicate taps', async () => {
  const pending = deferred<typeof comment>();
  api.createComment.mockReturnValue(pending.promise);
  openComposer();
  fireEvent.press(screen.getByLabelText('4 sao'));
  fireEvent.changeText(screen.getByLabelText('Nội dung bình luận'), 'One');
  fireEvent.press(screen.getByLabelText('Gửi bình luận'));
  fireEvent.press(screen.getByLabelText('Gửi bình luận'));
  await waitFor(() => expect(api.createComment).toHaveBeenCalledTimes(1));
  await act(async () => pending.resolve(comment));
});
test('cancel clears draft and does not send anything', () => {
  openComposer();
  fireEvent.changeText(screen.getByLabelText('Nội dung bình luận'), 'Draft');
  fireEvent.press(screen.getByLabelText('Hủy bình luận'));
  fireEvent.press(screen.getByLabelText('Viết bình luận và đánh giá'));
  expect(screen.getByLabelText('Nội dung bình luận').props.value).toBe('');
  expect(api.createComment).not.toHaveBeenCalled();
});
test('owner never sees edit/delete controls for comments or legacy ratings', async () => {
  authSession.store.setState({ status: 'authenticated', user, notice: null });
  open();
  await screen.findByText(comment.content);
  for (const label of [
    'Sửa bình luận',
    'Xóa bình luận',
    'Cập nhật đánh giá',
    'Xóa đánh giá của tôi',
  ])
    expect(screen.queryByText(label)).toBeNull();
});
test('reply hides stars and submits content only to the correct root', async () => {
  authSession.store.setState({ status: 'authenticated', user, notice: null });
  open();
  fireEvent.press((await screen.findAllByLabelText('Trả lời'))[0]);
  expect(screen.queryByLabelText('3 sao')).toBeNull();
  fireEvent.changeText(screen.getByLabelText('Nội dung phản hồi'), 'Trả lời');
  fireEvent.press(screen.getByLabelText('Gửi phản hồi'));
  await waitFor(() =>
    expect(api.createComment).toHaveBeenCalledWith(
      novel.id,
      { content: 'Trả lời', parentId: comment.id },
      expect.anything(),
    ),
  );
});
test('failed request keeps draft and never auto-retries a write', async () => {
  api.createComment.mockRejectedValue(new ApiError(429, 'Chờ trước khi thử lại.'));
  openComposer();
  fireEvent.press(screen.getByLabelText('4 sao'));
  fireEvent.changeText(screen.getByLabelText('Nội dung bình luận'), 'Draft');
  fireEvent.press(screen.getByLabelText('Gửi bình luận'));
  expect(await screen.findByText('Chờ trước khi thử lại.')).toBeVisible();
  expect(api.createComment).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText('Nội dung bình luận').props.value).toBe('Draft');
});
test('account change discards the old composer and its draft', async () => {
  openComposer();
  fireEvent.changeText(screen.getByLabelText('Nội dung bình luận'), 'Private draft');
  await act(async () => {
    authSession.store.setState({ status: 'guest', user: null });
  });
  expect(screen.queryByLabelText('Nội dung bình luận')).toBeNull();
  expect(api.createComment).not.toHaveBeenCalled();
});
test('profile displays identity/status and preloads allowed fields via owned GET me', async () => {
  login();
  open('/profile');
  expect(screen.getByText(user.email)).toBeVisible();
  expect(screen.getByText('Đang hoạt động')).toBeVisible();
  fireEvent.press(screen.getByText('Chỉnh sửa hồ sơ'));
  const field = await screen.findByLabelText('Tên hiển thị');
  expect(field.props.value).toBe(user.displayName);
  expect(screen.queryByLabelText('role')).toBeNull();
});
test('profile update sends only allowed fields and updates store plus private cache', async () => {
  login();
  const client = open('/profile');
  fireEvent.press(screen.getByText('Chỉnh sửa hồ sơ'));
  fireEvent.changeText(await screen.findByLabelText('Tên hiển thị'), ' Tên mới ');
  fireEvent.press(screen.getByText('Lưu hồ sơ'));
  await waitFor(() => expect(authSession.store.getState().user?.displayName).toBe('Tên mới'));
  expect(api.updateProfile).toHaveBeenCalledWith({ displayName: 'Tên mới' }, expect.anything());
  expect(client.getQueryData(['private', user.id, 0, 'profile'])).toMatchObject({
    displayName: 'Tên mới',
  });
});
test('profile hides avatar URL and rejects blank display name before submitting', async () => {
  login();
  open('/profile');
  fireEvent.press(screen.getByText('Chỉnh sửa hồ sơ'));
  fireEvent.changeText(await screen.findByLabelText('Tên hiển thị'), '   ');
  expect(screen.queryByLabelText('URL ảnh đại diện')).toBeNull();
  fireEvent.press(screen.getByText('Lưu hồ sơ'));
  expect(api.updateProfile).not.toHaveBeenCalled();
  expect(screen.getByText(/Tên hiển thị cần 1–100/)).toBeVisible();
});
test('late profile response cannot overwrite the next account and receives an aborted signal', async () => {
  login();
  const pending = deferred<Awaited<ReturnType<typeof feedbackApi.updateProfile>>>();
  api.updateProfile.mockReturnValue(pending.promise);
  open('/profile');
  fireEvent.press(screen.getByText('Chỉnh sửa hồ sơ'));
  await screen.findByLabelText('Tên hiển thị');
  fireEvent.press(screen.getByText('Lưu hồ sơ'));
  await waitFor(() => expect(api.updateProfile).toHaveBeenCalledTimes(1));
  const next = { ...user, id: reply.id, username: 'other', displayName: 'Tài khoản tiếp theo' };
  await act(async () =>
    authSession.store.setState({ status: 'authenticated', user: next, notice: null }),
  );
  await act(async () =>
    pending.resolve({ ...user, status: 'ACTIVE', displayName: 'KHÔNG HIỂN THỊ' }),
  );
  expect(authSession.store.getState().user).toEqual(next);
  expect(api.updateProfile.mock.calls[0][1]?.aborted).toBe(true);
  expect(screen.queryByText('KHÔNG HIỂN THỊ')).toBeNull();
});

test('profile can choose an avatar and return without losing the name draft', async () => {
  login();
  open('/profile');
  fireEvent.press(screen.getByText('Chỉnh sửa hồ sơ'));
  fireEvent.changeText(await screen.findByLabelText('Tên hiển thị'), 'Tên đang sửa');
  fireEvent.press(screen.getByLabelText('Thay ảnh đại diện'));
  expect(await screen.findByText('Chọn từ thư viện ảnh')).toBeVisible();
  fireEvent.press(screen.getByLabelText('Hủy đổi ảnh đại diện'));
  expect((await screen.findByLabelText('Tên hiển thị')).props.value).toBe('Tên đang sửa');
  expect(api.updateProfile).not.toHaveBeenCalled();
});
