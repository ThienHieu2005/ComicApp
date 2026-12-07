import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Alert } from '../../components/Alert';
import { useToast } from '../../components/toast-context';
import { safeError } from '../../lib/api/errors';
import { useAuth } from '../auth/auth-context';
import { storyKeys } from '../stories/queries';
import { chaptersApi } from './api';
import { chapterKeys } from './queries';
import type { ChapterMetadata } from './model';

export function DeleteChapter({
  chapter,
  detail = false,
}: {
  chapter: ChapterMetadata;
  detail?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const { session } = useAuth();
  const epoch = session.generation();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  async function remove() {
    if (lock.current || session.generation() !== epoch) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await chaptersApi.remove(chapter.id, chapter.updatedAt);
      if (session.generation() !== epoch) return;
      setOpen(false);
      if (detail) void navigate(`/stories/${chapter.storyId}/chapters`, { replace: true });
      await cache.cancelQueries({ queryKey: chapterKeys.detail(epoch, chapter.id) });
      cache.removeQueries({ queryKey: chapterKeys.detail(epoch, chapter.id) });
      void cache.invalidateQueries({ queryKey: ['chapters', 'list'] });
      void cache.invalidateQueries({ queryKey: storyKeys.lists });
      void cache.invalidateQueries({ queryKey: storyKeys.detail(epoch, chapter.storyId) });
      toast('Đã xóa chương. Ảnh Cloudinary được giữ lại.');
    } catch (err) {
      if (session.generation() !== epoch) return;
      setOpen(false);
      const failure = safeError(err);
      setError(
        failure.code === 'CHAPTER_STALE'
          ? 'Chương đã thay đổi. Hãy tải lại trang và kiểm tra trước khi xóa.'
          : failure.message,
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="chapters-publish">
      <button
        type="button"
        className="stories-button danger"
        disabled={busy}
        aria-label={`Xóa chương ${chapter.chapterNumber}`}
        onClick={() => {
          setError('');
          setOpen(true);
        }}
      >
        <Trash2 size={15} /> Xóa
      </button>
      {error && <Alert>{error}</Alert>}
      {open && (
        <ConfirmDialog
          title="Xóa vĩnh viễn chương?"
          confirmLabel="Xác nhận xóa chương"
          danger
          busy={busy}
          onCancel={() => setOpen(false)}
          onConfirm={() => void remove()}
        >
          <p>
            Chương {chapter.chapterNumber}: <strong>{chapter.title}</strong> (
            {chapter.publishStatus === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}).
          </p>
          <p>
            Nội dung, trang ảnh, dấu trang, lịch sử, tiến độ đọc và quyền mở khóa của chương này sẽ
            bị xóa. Không thể hoàn tác.
          </p>
          <p>
            Giữ nguyên truyện, chương khác và ảnh Cloudinary. Lịch sử giao dịch Coin được giữ, không
            tự hoàn Coin.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
