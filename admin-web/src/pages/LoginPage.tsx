import { useState } from 'react';
import { Navigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff, LockKeyhole, LoaderCircle, ShieldCheck } from 'lucide-react';
import { loginSchema, type LoginInput } from '../types/auth';
import { useAuth } from '../features/auth/auth-context';
import { safeError } from '../lib/api/errors';
import { Brand } from '../components/Brand';
import { Alert } from '../components/Alert';
export function LoginPage() {
  const { session, view } = useAuth();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  if (view.status === 'authenticated') return <Navigate to="/dashboard" replace />;
  async function submit(input: LoginInput) {
    setError(null);
    try {
      await session.login(input);
    } catch (failure) {
      setError(safeError(failure).message);
    } finally {
      resetField('password');
      setVisible(false);
    }
  }
  return (
    <main className="login-page">
      <section className="login-story" aria-label="ComicApp Admin Studio">
        <Brand light />
        <div className="login-story-content">
          <h1>
            Quản lý thư viện.
            <br />
            Chăm chút từng trang.
          </h1>
          <p>Truyện, chương và cộng đồng độc giả — trong một nơi.</p>
          <div className="login-capabilities">
            <span>
              01 <strong>Biên tập & xuất bản</strong>
            </span>
            <span>
              02 <strong>Quản lý thư viện</strong>
            </span>
            <span>
              03 <strong>Kiểm duyệt cộng đồng</strong>
            </span>
          </div>
        </div>
        <footer className="login-story-footer">
          <span>COMICAPP / ADMIN</span>
          <span>ComicApp</span>
        </footer>
      </section>
      <section className="login-form-panel">
        <div className="login-mobile-brand">
          <Brand />
        </div>
        <span className="secure-label">
          <ShieldCheck size={16} aria-hidden="true" /> KHU VỰC DÀNH CHO QUẢN TRỊ VIÊN
        </span>
        <div className="login-form-wrap">
          <span className="login-icon">
            <LockKeyhole size={25} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <h2>Đăng nhập quản trị</h2>
          <p className="login-subtitle">Đăng nhập để vào không gian quản trị ComicApp.</p>
          {view.notice && !error && <Alert kind="info">{view.notice}</Alert>}
          {error && <Alert>{error}</Alert>}
          <form onSubmit={handleSubmit(submit)} noValidate>
            <div className="field">
              <label htmlFor="email">Địa chỉ email</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="Nhập email quản trị viên"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email')}
              />
              {errors.email && (
                <p id="email-error" className="field-error">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor="password">Mật khẩu</label>
              <div className="password-field">
                <input
                  id="password"
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu của bạn"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
                />
                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  aria-pressed={visible}
                >
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" className="field-error">
                  {errors.password.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              className="button button-primary login-submit"
              disabled={isSubmitting || view.status === 'authenticating'}
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="spin" size={18} /> Đang đăng nhập…
                </>
              ) : (
                <>
                  Đăng nhập <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
          <div className="login-access-note">
            <ShieldCheck size={17} aria-hidden="true" />
            <p>
              Chỉ tài khoản có quyền <strong>ADMIN</strong> mới được truy cập.
              <br />
              Tải lại trang sẽ cần đăng nhập lại để bảo vệ phiên của bạn.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
