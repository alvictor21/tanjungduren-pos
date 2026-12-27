import { Link } from 'react-router-dom';
import { Boxes, ChevronRight, Package, TimerReset } from 'lucide-react';

const menus = [
  {
    to: '/pengaturan/produk-kategori',
    title: 'Produk & Kategori',
    description: 'Kelola daftar produk, harga, dan kategori menu.',
    icon: Package,
    accent: 'bg-[#E8F2EA] text-[#235347]',
  },
  {
    title: 'Stok Barang',
    description: 'Pantau jumlah stok dan persediaan barang.',
    icon: Boxes,
    accent: 'bg-[#FFF4D9] text-[#A67514]',
  },
  {
    title: 'Stop Jam Kerja',
    description: 'Akhiri jam kerja dan siapkan rekap laporan harian.',
    icon: TimerReset,
    accent: 'bg-[#EAF0FA] text-[#4B6DAA]',
  },
];

export default function SettingsPage() {
  return (
    <section className="min-h-full bg-[#F5F8F5] p-4 sm:p-6">
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#71907A]">Preferensi aplikasi</p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#163832]">Pengaturan</h1>
        <p className="mt-1 text-sm text-[#708176]">Pilih menu pengaturan yang ingin dikelola.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {menus.map(({ to, title, description, icon: Icon, accent }) => {
          const content = <><span className={`grid size-12 shrink-0 place-items-center rounded-xl ${accent}`}><Icon size={23}/></span><span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2 font-bold text-[#163832]">{title}<ChevronRight size={18} className="shrink-0 text-[#94A398] transition group-hover:translate-x-0.5 group-hover:text-[#235347]"/></span><span className="mt-2 block text-sm leading-relaxed text-[#748579]">{description}</span></span></>;
          const className = 'group flex min-h-40 items-start gap-4 rounded-2xl border border-[#E2EAE3] bg-white p-5 text-left shadow-[0_2px_10px_rgba(20,56,40,.05)] transition hover:-translate-y-0.5 hover:border-[#BBD4C1] hover:shadow-md';
          return to ? <Link key={title} to={to} className={className}>{content}</Link> : <button key={title} type="button" className={className}>{content}</button>;
        })}
      </div>
    </section>
  );
}
