/* global __dirname */
// Web viewport QA only. Every API and image is local/synthetic; no database or Cloudinary.
// First export with EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:4199/api to dist-ui-review.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { createRequire } = require('node:module');
const { chromium, expect } = createRequire(path.resolve(__dirname, '../../admin-web/package.json'))(
  '@playwright/test',
);
const root = path.resolve(__dirname, '../dist-ui-review');
const output = path.resolve(__dirname, '../test-results/dark-ui');
const stamp = '2026-10-31T00:00:00.000Z';
const uuid = (n) => `20000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const genres = ['Kỳ ảo', 'Phiêu lưu', 'Đời thường', 'Lãng mạn', 'Trinh thám', 'Hài hước'].map(
  (name, i) => ({ id: uuid(50 + i), name, slug: `genre-${i}` }),
);
const stories = [
  'Những ngày xanh',
  'Hành trình phía chân trời',
  'Thành phố trong mây',
  'Mùa hạ cuối cùng',
  'Người giữ những vì sao',
  'Khu vườn bí mật',
  'Một ngày bình yên',
  'Bên kia cánh cửa',
].map((title, i) => ({
  id: uuid(i + 1),
  title,
  slug: `qa-${i}`,
  type: i < 4 ? 'NOVEL' : 'COMIC',
  authorName: 'Tác giả kiểm thử',
  description:
    'Dữ liệu mô phỏng chỉ dùng để kiểm tra bố cục giao diện. Không phải dữ liệu truyện trong Database.',
  coverUrl: `http://127.0.0.1:4199/covers/${i}.svg`,
  status: 'ONGOING',
  genres: [genres[i % genres.length]],
  createdAt: stamp,
  updatedAt: stamp,
}));
const chapter = {
  id: uuid(90),
  storyId: stories[0].id,
  chapterNumber: 1,
  title: 'Một khởi đầu mới',
  createdAt: stamp,
  updatedAt: stamp,
};
const user = {
  id: uuid(100),
  username: 'qa_reader',
  email: 'reader@example.invalid',
  displayName: 'Bạn đọc WebNovel',
  avatarUrl: null,
  role: 'USER',
  status: 'ACTIVE',
  createdAt: stamp,
  updatedAt: stamp,
};
const list = (data, url) => {
  const page = Number(url.searchParams.get('page') || 1),
    limit = Number(url.searchParams.get('limit') || 20);
  return {
    success: true,
    data: data.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total: data.length, totalPages: Math.ceil(data.length / limit) },
  };
};
let browser, page;
const server = http.createServer((req, res) => {
  let file = path.resolve(
    root,
    '.' + decodeURIComponent(new URL(req.url, 'http://local').pathname),
  );
  if (!file.startsWith(root + path.sep) && file !== root) {
    res.writeHead(403);
    return res.end();
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html';
  if (!fs.existsSync(file)) file = path.join(root, 'index.html');
  res.setHeader(
    'Content-Type',
    {
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.css': 'text/css',
      '.png': 'image/png',
    }[path.extname(file)] || 'application/octet-stream',
  );
  fs.createReadStream(file).pipe(res);
});
async function main() {
  if (!fs.existsSync(path.join(root, 'index.html'))) throw new Error('Export dist-ui-review first');
  fs.mkdirSync(output, { recursive: true });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true });
  page = await browser.newPage({ viewport: { width: 393, height: 852 } });
  const unexpected = [],
    errors = [],
    passed = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      p = url.pathname;
    if (url.origin === origin) return route.continue();
    if (url.origin !== 'http://127.0.0.1:4199') {
      unexpected.push('external');
      return route.abort();
    }
    const headers = {
      'access-control-allow-origin': origin,
      'access-control-allow-headers': 'content-type,authorization',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
    };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (p.startsWith('/covers/')) {
      const i = Number(p.match(/\d+/)[0]),
        shades = ['#347D86', '#584C82', '#AA634D', '#677C52'];
      return route.fulfill({
        headers,
        contentType: 'image/svg+xml',
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="360"><rect width="240" height="360" fill="${shades[i % 4]}"/><circle cx="180" cy="85" r="80" fill="#ffffff20"/><path d="M0 280 L80 130 L170 250 L240 160 V360 H0Z" fill="#00000030"/><text x="22" y="310" fill="white" font-size="25" font-family="sans-serif">WEBNOVEL</text><text x="22" y="337" fill="white" font-size="12">UI FIXTURE ${i + 1}</text></svg>`,
      });
    }
    const send = (data) => route.fulfill({ headers, json: { success: true, data } });
    if (p === '/api/auth/login' && req.method() === 'POST')
      return send({
        user,
        accessToken: 'synthetic.access.signature',
        refreshToken: 'q'.repeat(64),
        expiresIn: 900,
        tokenType: 'Bearer',
      });
    if (p === '/api/auth/me') return send(user);
    if (p === '/api/genres') return send(genres);
    if (p === '/api/stories')
      return route.fulfill({
        headers,
        json: list(
          stories.filter(
            (s) => !url.searchParams.get('type') || s.type === url.searchParams.get('type'),
          ),
          url,
        ),
      });
    if (p === '/api/stories/rankings')
      return route.fulfill({
        headers,
        json: {
          ...list(
            stories.map((s, i) => ({
              ...s,
              rank: i + 1,
              readCount: 100 - i,
              ratingCount: 5,
              averageScore: 4.5,
            })),
            url,
          ),
          ranking: {
            kind: url.searchParams.get('kind') || 'reads',
            readMetric: 'STORED_AUTHENTICATED_HISTORY',
          },
        },
      });
    if (p === `/api/stories/${stories[0].id}`) return send(stories[0]);
    if (p === `/api/chapters/${chapter.id}`)
      return send({
        ...chapter,
        type: 'NOVEL',
        content:
          'Một trang sách mở ra một hành trình mới.\n\nĐoạn văn kiểm thử dùng để xem bố cục trình đọc trên màn hình nhỏ.\n\n'.repeat(
            18,
          ),
      });
    if (p === `/api/stories/${stories[0].id}/chapters`)
      return route.fulfill({ headers, json: list([chapter], url) });
    if (p === `/api/stories/${stories[0].id}/ratings`)
      return route.fulfill({
        headers,
        json: {
          ...list(
            [4, 5].map((score, i) => ({
              id: uuid(150 + i),
              storyId: stories[0].id,
              score,
              reviewText: i
                ? 'Một câu chuyện dễ đọc, bố cục rõ ràng.'
                : 'Nội dung được trình bày rất dễ theo dõi.',
              user: {
                username: `reader_${i}`,
                displayName: i ? 'Bạn đọc Minh Anh' : 'Người yêu sách',
                avatarUrl: null,
              },
              createdAt: stamp,
              updatedAt: stamp,
            })),
            url,
          ),
          summary: {
            averageScore: 4.5,
            totalRatings: 2,
            distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
          },
        },
      });
    if (p === `/api/stories/${stories[0].id}/comments`)
      return route.fulfill({
        headers,
        json: list(
          [0, 1].map((i) => ({
            id: uuid(170 + i),
            storyId: stories[0].id,
            parentId: null,
            content: i
              ? 'Mình thích cách kể chuyện trong chương đầu.'
              : 'Một hành trình nhẹ nhàng, rất mong chờ chương tiếp theo.',
            user: {
              username: `reader_${i}`,
              displayName: i ? 'Minh Anh' : 'Bạn đọc WebNovel',
              avatarUrl: null,
            },
            createdAt: stamp,
            updatedAt: stamp,
            replies: [],
            repliesPagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
          })),
          url,
        ),
      });
    if (p === '/api/me/favorites')
      return route.fulfill({
        headers,
        json: list(
          stories
            .slice(0, 4)
            .map((story, i) => ({ id: uuid(120 + i), storyId: story.id, story, createdAt: stamp })),
          url,
        ),
      });
    if (p === '/api/me/reading-progress')
      return route.fulfill({
        headers,
        json: list(
          [
            {
              id: uuid(180),
              storyId: stories[0].id,
              chapterId: chapter.id,
              story: stories[0],
              chapter,
              progressPercent: 25,
              updatedAt: stamp,
            },
          ],
          url,
        ),
      });
    if (p === '/api/me/coins')
      return send({
        balance: 30,
        transactions: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    if (p === '/api/me/coins/tasks')
      return send({
        day: '2026-10-31',
        timeZone: 'Asia/Ho_Chi_Minh',
        checkedIn: false,
        checkInReward: 10,
        missions: [
          {
            kind: 'READ_TEN',
            title: 'Đọc 10 chương khác nhau',
            progress: 4,
            target: 10,
            reward: 30,
            claimed: false,
          },
          {
            kind: 'BOOKMARK',
            title: 'Lưu một dấu trang mới',
            progress: 1,
            target: 1,
            reward: 5,
            claimed: true,
          },
          {
            kind: 'READ_THREE',
            title: 'Đọc 3 chương trong ngày',
            progress: 1,
            target: 3,
            reward: 20,
            claimed: false,
          },
          {
            kind: 'FAVORITE',
            title: 'Thêm truyện vào yêu thích',
            progress: 1,
            target: 1,
            reward: 5,
            claimed: false,
          },
        ],
      });
    unexpected.push(req.method() + ' ' + p);
    return route.abort();
  });
  async function snap(name) {
    await page.screenshot({ path: path.join(output, name + '.png') });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    passed.push(name);
  }
  await page.goto(origin);
  await expect(page.getByText('Mới trên giá sách', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Xem Những ngày xanh', exact: true }).first(),
  ).toBeVisible();
  await snap('01-home');
  await page.getByLabel('Tìm kiếm truyện', { exact: true }).click();
  await expect(page.getByText('Nhập tên truyện để tìm kiếm', { exact: true })).toBeVisible();
  await snap('24-search-empty');
  await page.getByLabel('Tìm truyện theo tên', { exact: true }).fill('Những ngày');
  await expect(page.getByText('Kết quả cho “Những ngày”', { exact: true })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Xem Những ngày xanh', exact: true }),
  ).toBeVisible();
  await snap('25-search-results');
  await page.getByLabel('Xóa tìm kiếm', { exact: true }).click();
  await expect(page.getByText('Nhập tên truyện để tìm kiếm', { exact: true })).toBeVisible();
  await page.getByLabel('Quay lại', { exact: true }).click();
  await expect(page.getByLabel('Home', { exact: true })).toBeVisible();
  await page.getByLabel('Explore', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Thể loại: Kỳ ảo', exact: true })).toBeVisible();
  await snap('02-explore');
  await page.goto(origin + '/story/' + stories[0].id);
  await expect(page.getByText('1 chương đã xuất bản', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bắt đầu đọc', exact: true })).toBeEnabled();
  await snap('03-story');
  await page.goto(origin + '/');
  await page.getByLabel('Rankings', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Hạng 1: Những ngày xanh' })).toBeVisible();
  await snap('04-rankings');
  await page.goto(origin + '/library');
  await expect(page.getByText('Truyện bạn lưu, ở đây.', { exact: true })).toBeVisible();
  await snap('05-guest-library');
  await page.goto(origin + '/register');
  await expect(page.getByLabel('Username', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đăng ký', exact: true })).toBeVisible();
  await snap('26-register');
  await page.goto(origin + '/login');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('SyntheticOnly123!');
  await snap('06-login');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByLabel('Profile', { exact: true })).toBeVisible();
  await page.getByLabel('Profile', { exact: true }).click();
  await expect(page.getByText(user.displayName, { exact: true })).toBeVisible();
  await snap('07-profile');
  await page.getByLabel('Library', { exact: true }).click();
  await expect(page.getByLabel('Thêm truyện', { exact: true })).toBeVisible();
  await snap('19-shelf-dark');
  await page.getByRole('button', { name: 'Giá sách: Đã đọc', exact: true }).click();
  await expect(page.getByText('25%', { exact: true })).toBeVisible();
  await snap('20-read-dark');
  await page.getByLabel('Profile', { exact: true }).click();
  await page.getByRole('radio', { name: 'Giao diện sáng', exact: true }).click();
  await page.getByLabel('Library', { exact: true }).click();
  await page.getByRole('button', { name: 'Giá sách: Kệ sách', exact: true }).click();
  await expect(page.getByLabel('Thêm truyện', { exact: true })).toBeVisible();
  await snap('21-shelf-light');
  await page.getByRole('button', { name: 'Giá sách: Đã đọc', exact: true }).click();
  await expect(page.getByText('25%', { exact: true })).toBeVisible();
  await snap('22-read-light');
  await page.getByLabel('Profile', { exact: true }).click();
  await page.getByText('Ví Coin · Điểm danh · Nhiệm vụ', { exact: true }).click();
  await expect(page.getByText('Điểm danh hằng ngày', { exact: true })).toBeVisible();
  await snap('08-wallet');
  // Reload as Guest: Web sessions intentionally live in memory, device appearance persists.
  await page.goto(origin + '/profile');
  await page.getByRole('radio', { name: 'Giao diện sáng', exact: true }).click();
  await expect(page.getByText('Chào bạn đọc', { exact: true })).toHaveCSS(
    'color',
    'rgb(32, 35, 52)',
  );
  await snap('09-profile-light');
  await page.getByLabel('Home', { exact: true }).click();
  await page.getByLabel('Đề xuất truyện', { exact: true }).click();
  await expect(page.getByText('Mới trên giá sách', { exact: true })).toHaveCSS(
    'color',
    'rgb(32, 35, 52)',
  );
  await snap('10-home-light');
  await page.getByLabel('Explore', { exact: true }).click();
  await expect(page.getByText('Kho sách', { exact: true }).first()).toHaveCSS(
    'color',
    'rgb(32, 35, 52)',
  );
  await snap('11-explore-light');
  await page.getByLabel('Bộ lọc nâng cao', { exact: true }).click();
  await expect(page.getByText('Lưu lại', { exact: true })).toBeVisible();
  await page.getByLabel('Trạng thái: Hoàn thành', { exact: true }).click();
  await snap('23-filter-sheet-light');
  await page.getByText('Hủy', { exact: true }).click();
  await expect(page.getByText('Lưu lại', { exact: true })).toHaveCount(0);
  await page.goto(origin + '/story/' + stories[0].id);
  await expect(page.getByText('Chương (1)', { exact: true })).toHaveCSS('color', 'rgb(32, 35, 52)');
  await snap('12-story-light-after-reload');
  await page.getByText('Bình luận', { exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Bắt đầu đọc', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu vào giá sách', exact: true })).toBeVisible();
  await snap('14-book-comments-light');
  await page.getByLabel('Xem đánh giá truyện', { exact: true }).click();
  await expect(page.getByText('4.50 / 5', { exact: true })).toBeVisible();
  await expect(page.getByText('Đánh giá truyện này', { exact: true })).toBeVisible();
  await snap('15-book-ratings-light');
  await page.getByRole('button', { name: 'Về truyện', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bắt đầu đọc', exact: true })).toBeVisible();
  await page.goto(origin + `/reader/${chapter.id}?storyId=${stories[0].id}`);
  await expect(page.getByText(chapter.title, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Danh sách chương', exact: true })).toBeVisible();
  await snap('16-reader-compact-tools');
  await page.getByRole('button', { name: 'Tùy chỉnh đọc', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Tăng cỡ chữ', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Tăng cỡ chữ', exact: true }).click();
  await expect(page.getByText('22 px', { exact: true })).toBeVisible();
  await snap('17-reader-compact-settings');
  await page.getByRole('button', { name: 'Đóng tùy chỉnh', exact: true }).click();
  await page.getByRole('button', { name: 'Ẩn công cụ', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Tùy chỉnh đọc', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Quay lại', exact: true })).toBeVisible();
  await snap('18-reader-hidden-tools');
  await page.goto(origin + '/profile');
  await expect(page.getByRole('radio', { name: 'Giao diện sáng', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: 'Giao diện tối', exact: true }).click();
  await expect(page.getByText('Chào bạn đọc', { exact: true })).toHaveCSS(
    'color',
    'rgb(244, 244, 244)',
  );
  await snap('13-guest-dark-restored');
  expect(errors).toEqual([]);
  expect(unexpected).toEqual([]);
  console.log(
    JSON.stringify({
      passed: passed.length,
      failed: 0,
      screenshots: output,
      externalRequests: unexpected.length,
      realWrites: 0,
    }),
  );
}
main()
  .catch(async (error) => {
    await page?.screenshot({ path: path.join(output, 'failure.png') }).catch(() => {});
    console.error(String(error.message).slice(0, 1800));
    console.error(
      'Dark UI smoke failed; inspect local screenshot and assertions. No real API called.',
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    server.close();
  });
