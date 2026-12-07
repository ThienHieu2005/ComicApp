import { ArrowUpRight, RefreshCw, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../features/auth/auth-context';
import { DashboardStatistics } from '../features/users/DashboardStatistics';
export function DashboardPage() {
  const { view, checking, recheck } = useAuth();
  const user = view.user!;
  return (
    <div className="dashboard">
      <div className="page-title-row">
        <div>
          <h1>Dashboard</h1>
          <p>Theo dõi thư viện và hoạt động của độc giả.</p>
        </div>
      </div>
      <DashboardStatistics />
      <div className="admin-shortcuts" aria-label="Quản lý nhanh">
        <Link to="/stories">
          <span>
            Thư viện truyện<small>Biên tập truyện và chương</small>
          </span>
          <ArrowUpRight size={18} />
        </Link>
        <Link to="/comments">
          <span>
            Bình luận<small>Xem và kiểm duyệt thảo luận</small>
          </span>
          <ArrowUpRight size={18} />
        </Link>
        <Link to="/users">
          <span>
            Người dùng<small>Quản lý tài khoản độc giả</small>
          </span>
          <ArrowUpRight size={18} />
        </Link>
      </div>
      <section className="admin-session" aria-label="Tài khoản quản trị">
        <div>
          <strong>{user.displayName}</strong>
          <span>{user.email}</span>
        </div>
        <button className="text-button" disabled={checking} onClick={recheck}>
          {checking ? <LoaderCircle className="spin" size={15} /> : <RefreshCw size={15} />}
          {checking ? 'Đang xác thực…' : 'Kiểm tra lại phiên'}
        </button>
      </section>
    </div>
  );
}
