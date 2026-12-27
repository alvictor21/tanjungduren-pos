import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useEffect, useState } from 'react';
import LoginPage from '../Pages/LoginPage';
import UserLayout from '../Layouts/UserLayout';
import { POSProvider } from '../context';
import { getCurrentUser } from '../services/api';

function ProtectedApp() {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    let mounted = true;
    getCurrentUser().then((current) => { if (mounted) { setUser(current); setStatus('signed-in'); } }).catch(() => { if (mounted) setStatus('signed-out'); });
    return () => { mounted = false; };
  }, []);
  if (status === 'checking') return <div className="grid h-full place-items-center text-sm text-[#607766]">Memeriksa sesi...</div>;
  if (status === 'signed-out') return <Navigate to="/login" replace />;
  return <POSProvider><UserLayout user={user} onLogout={() => setStatus('signed-out')} /></POSProvider>;
}

function LoginRoute() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => { getCurrentUser().then(() => setSignedIn(true)).catch(() => {}); }, []);
  return signedIn ? <Navigate to="/dashboard" replace /> : <LoginPage />;
}

export default function UserRoutes() {
  return <div className="flex min-h-dvh w-full items-center justify-center bg-[#0d1f1b] sm:p-3"><div className="relative h-dvh w-full overflow-hidden bg-[#f5f7f4] sm:h-[min(100dvh-24px,834px)] sm:max-w-[1194px] sm:rounded-2xl sm:border sm:border-white/15 sm:shadow-[0_24px_70px_rgba(0,0,0,0.45)]"><BrowserRouter><Routes><Route path="/login" element={<LoginRoute/>}/><Route path="/signup" element={<Navigate to="/login" replace/>}/><Route path="/forgot-password" element={<Navigate to="/login" replace/>}/><Route path="/*" element={<ProtectedApp/>}/></Routes></BrowserRouter></div></div>;
}
