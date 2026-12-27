import { NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  ShoppingCart,
  ClipboardList,
  CircleDollarSign,
  FileBarChart2,
  Settings,
  LogOut,
} from 'lucide-react';
import Dashboard from '../Pages/Dashboard';
import POS from '../Pages/POS';
import OrderPage from '../Pages/OrderPage';
import TransactionPage from '../Pages/TransactionPage';
import ReportPage from '../Pages/ReportPage';
import SettingsPage from '../Pages/SettingsPage';
import { ProductCategoryHub, ProductManagementPage, CategoryManagementPage } from '../Pages/CatalogPages';
import { logout as logoutApi } from '../services/api';

const navigation = [
  ['/dashboard', 'Dashboard', LayoutGrid],
  ['/pos', 'POS', ShoppingCart],
  ['/pesanan', 'Pesanan', ClipboardList],
  ['/transaksi', 'Transaksi', CircleDollarSign],
  ['/laporan', 'Laporan', FileBarChart2],
];

function ComingSoon() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <div className="text-xs font-bold tracking-widest text-[#235347]">TANJUNG DUREN POS</div>
      <h1 className="mt-2 font-[Manrope] text-2xl font-bold text-[#172b24]">
        Halaman dalam pengembangan
      </h1>
      <p className="mt-2 text-sm text-[#76877d]">
        Halaman ini akan segera tersedia. Gunakan menu di sisi kiri untuk berpindah halaman.
      </p>
    </div>
  );
}

export default function UserLayout() {
  const navigate = useNavigate();

  const logout = async () => {
    try { await logoutApi(); } finally { navigate('/login', { replace: true }); }
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#DFF0E3] text-[#172b24]">
      <aside className="flex h-full w-[82px] shrink-0 flex-col items-center bg-[#0B2B26] py-3 text-[#d5e3da]">
        <nav className="flex w-full flex-1 flex-col gap-2">
          {navigation.map(([path, label, Icon]) => (
            <NavLink
              key={path}
              to={path}
              title={label}
              aria-label={label}
              className={({ isActive }) =>
                `grid h-14 w-full place-items-center transition ${
                  isActive
                    ? 'bg-[#E5A93B] text-white'
                    : 'text-[#d5e3da] hover:bg-[#163832] hover:text-white'
                }`
              }
            >
              <Icon size={25} strokeWidth={2} />
            </NavLink>
          ))}
        </nav>

        <div className="flex w-full flex-col items-center gap-1 pt-2">
          <NavLink
            to="/pengaturan"
            title="Pengaturan"
            aria-label="Pengaturan"
            className={({ isActive }) => `grid h-12 w-full place-items-center transition ${isActive ? 'bg-[#E5A93B] text-white' : 'text-[#c3d4ca] hover:bg-[#163832] hover:text-white'}`}
          >
            <Settings size={24} strokeWidth={2} />
          </NavLink>
          <button
            type="button"
            onClick={logout}
            title="Logout Akun"
            aria-label="Logout Akun"
            className="grid h-10 w-full place-items-center text-[#8eb69b] transition hover:bg-[#163832] hover:text-white"
          >
            <LogOut size={18} strokeWidth={2} />
          </button>
        </div>
      </aside>

      <main className="h-full min-w-0 flex-1 overflow-y-auto">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/pos" element={<POS />} />
          <Route path="/pesanan" element={<OrderPage />} />
          <Route path="/transaksi" element={<TransactionPage />} />
          <Route path="/laporan" element={<ReportPage />} />
          <Route path="/pengaturan" element={<SettingsPage />} />
          <Route path="/pengaturan/produk-kategori" element={<ProductCategoryHub />} />
          <Route path="/pengaturan/produk-kategori/produk" element={<ProductManagementPage />} />
          <Route path="/pengaturan/produk-kategori/kategori" element={<CategoryManagementPage />} />
          <Route path="*" element={<ComingSoon />} />
        </Routes>
      </main>
    </div>
  );
}
