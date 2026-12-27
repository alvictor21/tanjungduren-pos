import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Sparkles } from 'lucide-react';
import Swal from 'sweetalert2';
import { login } from '../services/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const title =
    mode === 'login'
      ? 'Selamat datang kembali'
      : mode === 'signup'
        ? 'Buat akun baru'
        : 'Atur ulang password';

  const submit = async (event) => {
    event.preventDefault();
    if (!email.trim()) return setNotice('Masukkan alamat email Anda terlebih dahulu.');
    if (mode === 'forgot') return setNotice('Silakan hubungi administrator untuk pemulihan password.');
    if (!password.trim()) return setNotice('Masukkan password Anda terlebih dahulu.');
    setLoading(true);
    setNotice('');
    try {
      await login({ email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const message = error.response?.data?.message || error.response?.data?.errors?.email?.[0] || 'Login gagal. Periksa koneksi dan kredensial Anda.';
      setNotice(message);
      Swal.fire({ icon: 'error', title: 'Login gagal', text: message, confirmButtonColor: '#235347' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid h-full w-full grid-cols-[.9fr_1.1fr] overflow-hidden bg-white">
      <section className="relative flex flex-col overflow-hidden bg-[#0b2b26] px-10 py-8 text-[#f5faf5]">
        <div className="z-10 flex items-center gap-3 font-bold">
          <span className="grid size-10 place-items-center rounded-xl bg-[#8eb69b] text-sm font-extrabold text-[#0b2b26]">
            TD
          </span>
          <span>
            Tanjung Duren
            <small className="mt-0.5 block text-[10px] font-medium tracking-[.2em] text-[#a4c0ac]">
              POINT OF SALE
            </small>
          </span>
        </div>

        <div className="z-10 my-auto max-w-md py-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#b7d5be]">
            <Sparkles size={14} /> OPERASIONAL LEBIH MUDAH
          </span>
          <h1 className="mt-6 font-[Manrope] text-4xl font-bold leading-tight tracking-tight">
            Kelola bisnis,
            <br />
            <em className="not-italic text-[#8eb69b]">bertumbuh</em> bersama.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#b6c9bc]">
            Satu tempat untuk memantau penjualan, mengelola pesanan, dan memahami
            performa bisnis Anda.
          </p>
        </div>

        <div className="z-10 flex flex-col gap-1 text-xs text-[#8ca99b]">
          <span>© 2026 Tanjung Duren POS</span>
          <span className="text-[#718e7f]">Dirancang untuk tablet kasir</span>
        </div>
        <div className="pointer-events-none absolute -right-56 top-[10%] size-[420px] rounded-full border border-white/5" />
        <div className="pointer-events-none absolute -right-40 top-[18%] size-[320px] rounded-full border border-white/5" />
      </section>

      <section className="relative flex items-center justify-center px-10 py-8">
        <div className="w-full max-w-sm">
          {mode !== 'login' && (
            <button
              type="button"
              className="mb-5 flex items-center gap-2 border-0 bg-transparent p-0 text-xs font-medium text-[#65776a]"
              onClick={() => {
                setMode('login');
                setNotice('');
              }}
            >
              <ArrowLeft size={16} /> Kembali ke login
            </button>
          )}

          <div className="mb-2 text-[11px] font-bold tracking-[.15em] text-[#557860]">
            {mode === 'login'
              ? 'MASUK KE AKUN ANDA'
              : mode === 'signup'
                ? 'MULAI SEKARANG'
                : 'BANTUAN AKUN'}
          </div>
          <h2 className="font-[Manrope] text-3xl font-extrabold tracking-tight text-[#1a3027]">
            {title}
          </h2>
          <p className="mb-6 mt-2 text-xs leading-5 text-[#717e74]">
            {mode === 'login'
              ? 'Masukkan email dan password untuk melanjutkan ke dashboard.'
              : mode === 'signup'
                ? 'Daftarkan akun untuk mulai mengelola operasional toko.'
                : 'Kami akan membantu Anda mendapatkan akses kembali.'}
          </p>

          <form className="flex flex-col" onSubmit={submit}>
            <label className="mb-2 text-xs font-semibold text-[#34483a]" htmlFor="email">
              Email
            </label>
            <div className="mb-4 flex h-11 items-center gap-2.5 rounded-lg border border-[#d6e2d8] px-3 text-[#7f9184] focus-within:border-[#235347] focus-within:ring-4 focus-within:ring-[#8eb69b]/20">
              <Mail size={18} />
              <input
                className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[#25392c] outline-none placeholder:text-[#a6b1a8]"
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {mode !== 'forgot' && (
              <>
                <div className="flex items-center justify-between">
                  <label
                    className="mb-2 text-xs font-semibold text-[#34483a]"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="mb-2 border-0 bg-transparent p-0 text-xs font-semibold text-[#235347]"
                      onClick={() => {
                        setMode('forgot');
                        setNotice('');
                      }}
                    >
                      Lupa password?
                    </button>
                  )}
                </div>
                <div className="mb-4 flex h-11 items-center gap-2.5 rounded-lg border border-[#d6e2d8] px-3 text-[#7f9184] focus-within:border-[#235347] focus-within:ring-4 focus-within:ring-[#8eb69b]/20">
                  <LockKeyhole size={18} />
                  <input
                    className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[#25392c] outline-none placeholder:text-[#a6b1a8]"
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="grid place-items-center border-0 bg-transparent p-1 text-[#7f9184]"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </>
            )}

            {notice && (
              <div
                className="mb-3 rounded-lg bg-[#edf6ee] p-3 text-xs text-[#2d623b]"
                role="status"
              >
                {notice}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 flex h-11 items-center justify-center gap-2 rounded-lg bg-[#235347] text-sm font-semibold text-white transition hover:bg-[#163832]"
            >
              {loading ? 'Memproses...' : mode === 'login'
                ? 'Masuk ke Dashboard'
                : mode === 'signup'
                  ? 'Buat akun'
                  : 'Kirim instruksi'}
              <ArrowRight size={17} />
            </button>
          </form>

          <div className="mt-5 text-center text-xs text-[#7c877e]">
            {mode === 'forgot' ? (
              <button type="button" className="border-0 bg-transparent p-0 font-semibold text-[#235347]" onClick={() => { setMode('login'); setNotice(''); }}>Kembali masuk</button>
            ) : 'Akun kasir dikelola oleh administrator.'}
          </div>
        </div>
        <div className="absolute bottom-4 text-center text-[11px] text-[#8f9991]">
          Akses aman untuk operasional Tanjung Duren
        </div>
      </section>
    </main>
  );
}
