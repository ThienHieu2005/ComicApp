import { render, screen, fireEvent } from '@testing-library/react-native';
import { paginateNovel, novelPageAt } from '../src/features/reader/novel-pagination';
import { NovelPages } from '../src/features/reader/NovelPages';
import { readerThemes } from '../src/features/reader/theme';
const content = 'Dòng một tiếng Việt.\nDòng hai 🌿.\nDòng cuối.';
const lines = content.split('\n').map((text) => ({ text, height: 40 }));
test('pagination preserves every source character and maps offsets to the correct page', () => {
  const pages = paginateNovel(content, lines, 45);
  expect(pages).toHaveLength(3);
  expect(pages.map((p) => p.text).join('')).toBe(content);
  expect(pages[1].start).toBe(content.indexOf('Dòng hai'));
  expect(novelPageAt(pages, pages[1].start + 2)).toBe(1);
  expect(novelPageAt(pages, content.length)).toBe(2);
});
test('repeated lines and blank paragraphs remain in order without missing text', () => {
  const text = 'Lặp\n\nLặp\nKết thúc';
  const pages = paginateNovel(
    text,
    text.split('\n').map((text) => ({ text, height: 30 })),
    60,
  );
  expect(pages.map((p) => p.text).join('')).toBe(text);
  expect(pages[1].start).toBe(text.lastIndexOf('Lặp'));
});
function open() {
  const onPosition = jest.fn();
  render(
    <NovelPages
      chapterId="chapter"
      content={content}
      title="Chương thử"
      fontSize={20}
      lineSpacing={1.8}
      theme={readerThemes.light}
      saved={null}
      restoreReady
      onPosition={onPosition}
    />,
  );
  fireEvent(screen.getByTestId('novel-page-viewport'), 'layout', {
    nativeEvent: { layout: { width: 360, height: 125 } },
  });
  fireEvent(
    screen.getByTestId('novel-page-measure', { includeHiddenElements: true }),
    'textLayout',
    { nativeEvent: { lines } },
  );
  return onPosition;
}
test('buttons and horizontal swipe save text offsets, while layout alone never saves progress', () => {
  const report = open();
  expect(screen.getByText('Trang 1 / 3')).toBeTruthy();
  expect(report).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Trang trước')).toBeDisabled();
  fireEvent.press(screen.getByLabelText('Trang sau'));
  expect(report).toHaveBeenLastCalledWith(
    expect.objectContaining({ textOffset: content.indexOf('Dòng hai'), pageNumber: null }),
  );
  fireEvent(screen.getByTestId('novel-pages'), 'scrollBeginDrag');
  fireEvent(screen.getByTestId('novel-pages'), 'momentumScrollEnd', {
    nativeEvent: { contentOffset: { x: 720 } },
  });
  expect(screen.getByText('Trang 3 / 3')).toBeTruthy();
  expect(screen.getByLabelText('Trang sau')).toBeDisabled();
});

test('layout changes keep the current paragraph and do not generate progress writes', () => {
  const report = open();
  fireEvent.press(screen.getByLabelText('Trang sau'));
  report.mockClear();
  fireEvent(screen.getByTestId('novel-page-viewport'), 'layout', {
    nativeEvent: { layout: { width: 420, height: 125 } },
  });
  fireEvent(
    screen.getByTestId('novel-page-measure', { includeHiddenElements: true }),
    'textLayout',
    { nativeEvent: { lines } },
  );
  expect(screen.getByText('Trang 2 / 3')).toBeTruthy();
  expect(report).not.toHaveBeenCalled();
});
