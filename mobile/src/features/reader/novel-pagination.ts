export interface MeasuredLine {
  text: string;
  height: number;
}
// Keep slices of the original UTF-16 text, including whitespace and newlines.
export function paginateNovel(content: string, lines: MeasuredLine[], height: number) {
  const starts = [0];
  let cursor = 0,
    used = 0;
  for (const line of lines) {
    const found = line.text ? content.indexOf(line.text, cursor) : cursor;
    const start = found >= cursor ? found : cursor;
    if (used > 0 && used + line.height > height && start > starts[starts.length - 1]) {
      starts.push(start);
      used = 0;
    }
    used += line.height;
    if (line.text && found >= 0) cursor = found + line.text.length;
  }
  return starts.map((start, i) => ({
    start,
    text: content.slice(start, starts[i + 1] ?? content.length),
  }));
}
export function novelPageAt(pages: { start: number }[], offset: number) {
  for (let i = pages.length - 1; i >= 0; i--) if (pages[i].start <= offset) return i;
  return 0;
}
