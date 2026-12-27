import { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Wallet,
  ArrowUpRight,
  ReceiptText,
  ShoppingCart,
  CalendarDays,
  ChevronDown,
} from 'lucide-react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
} from 'chart.js';
import { usePOS } from '../context';
import SyncButton from '../Components/SyncButton';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip);

const periods = ['Hari Ini', '7 Hari', '1 Bulan', '6 Bulan', 'Lifetime', 'Custom Range'];
const currency = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n || 0);

function periodLabel(period) {
  if (period === 'Hari Ini')
    return new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  if (period === '7 Hari') return '7 hari terakhir';
  if (period === '1 Bulan') return '30 hari terakhir';
  if (period === '6 Bulan') return '6 bulan terakhir';
  return period === 'Custom Range' ? 'Pilih rentang tanggal' : 'Semua waktu';
}

function Stat({ title, value, icon: Icon, tone = '' }) {
  return (
    <article className="rounded-xl border border-[#dce8df] bg-white p-4 shadow-sm">
      <div
        className={`mb-3 grid size-9 place-items-center rounded-lg ${
          tone || 'bg-[#eaf2ec] text-[#235347]'
        }`}
      >
        <Icon size={18} />
      </div>
      <div className="text-xs font-medium text-[#6f7e73]">{title}</div>
      <strong className="mt-1 block whitespace-nowrap font-[Manrope] text-lg font-bold text-[#1a3027]">
        {value}
      </strong>
    </article>
  );
}

export default function Dashboard() {
  const { orders, total } = usePOS();
  const [period, setPeriod] = useState('7 Hari');
  const completed = useMemo(
    () => orders.filter((order) => order.status === 'completed'),
    [orders]
  );

  const metrics = useMemo(
    () => ({
      revenue: completed.reduce((sum, order) => sum + total(order), 0),
      count: completed.length,
      qty: completed.reduce(
        (sum, order) => sum + order.items.reduce((q, item) => q + item.quantity, 0),
        0
      ),
    }),
    [completed, total]
  );

  const recent = [...completed]
    .sort(
      (a, b) =>
        new Date(b.completedAt || b.createdAt) - new Date(a.completedAt || a.createdAt)
    )
    .slice(0, 5);

  const categoryNames = ['Makanan', 'Minuman', 'Dessert', 'Snack'];
  const categoryTotals = categoryNames.map((name) =>
    completed.reduce(
      (sum, order) =>
        sum +
        order.items.reduce((sub, item) => {
          const id = Number(item.productId?.slice(-3));
          const category =
            id >= 1 && id <= 4
              ? 'Makanan'
              : id >= 5 && id <= 8
                ? 'Snack'
                : id === 13 || id === 15
                  ? 'Dessert'
                  : 'Minuman';
          return sub + (category === name ? item.unitPrice * item.quantity : 0);
        }, 0),
      0
    )
  );
  const categorySum = categoryTotals.reduce((a, b) => a + b, 0);

  const labels =
    period === 'Hari Ini'
      ? ['09.00', '11.00', '13.00', '15.00', '17.00', '19.00', '21.00']
      : ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const chartValues = [0.08, 0.13, 0.11, 0.18, 0.16, 0.22, 0.12].map((r) =>
    Math.round(metrics.revenue * r)
  );

  return (
    <div className="space-y-4 p-5 lg:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[.14em] text-[#3f6954]">
            RINGKASAN BISNIS
          </div>
          <h1 className="mt-0.5 font-[Manrope] text-2xl font-extrabold tracking-tight text-[#172b24]">
            Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-[#69796e]">
            Pantau performa dan aktivitas bisnis Anda.
          </p>
        </div>

        <div className="flex items-center gap-2"><SyncButton/><label className="relative flex cursor-pointer items-center gap-2 rounded-lg border border-[#cfe0d3] bg-white px-3.5 py-2.5 text-xs font-medium text-[#2c4536] shadow-sm">
          <CalendarDays size={16} />
          <span>{period}</span>
          <ChevronDown size={15} />
          <select
            aria-label="Filter periode dashboard"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            {periods.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label></div>
      </div>

      <div className="flex gap-1.5 text-xs text-[#69796e]">
        Periode laporan: <b className="font-semibold text-[#235347]">{periodLabel(period)}</b>
      </div>

      <div className="grid grid-cols-4 gap-3.5">
        <Stat title="Omzet" value={currency(metrics.revenue)} icon={Wallet} />
        <Stat
          title="Pendapatan"
          value={currency(metrics.revenue)}
          icon={ArrowUpRight}
          tone="bg-[#e5f3e9] text-[#378154]"
        />
        <Stat
          title="Transaksi"
          value={metrics.count}
          icon={ReceiptText}
          tone="bg-[#fbf2df] text-[#bb8d2c]"
        />
        <Stat
          title="Produk Terjual"
          value={metrics.qty}
          icon={ShoppingCart}
          tone="bg-[#eeebf8] text-[#7263a4]"
        />
      </div>

      <div className="grid grid-cols-[1.65fr_1fr] gap-4">
        <section className="rounded-xl border border-[#dce8df] bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#1c3329]">Ikhtisar Penjualan</h2>
              <p className="mt-0.5 text-xs text-[#75857a]">Tren omzet · {period}</p>
            </div>
            <span className="flex items-center gap-1.5 text-xs text-[#4f6958]">
              <i className="size-2.5 rounded-full bg-[#235347]" />
              Omzet
            </span>
          </div>
          <div className="h-48">
            <Line
              data={{
                labels,
                datasets: [
                  {
                    data: chartValues,
                    borderColor: '#235347',
                    backgroundColor: 'rgba(35,83,71,.09)',
                    fill: true,
                    tension: 0.38,
                    pointRadius: 3,
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#235347',
                    pointBorderWidth: 2,
                  },
                ],
              }}
              options={{
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    callbacks: { label: (c) => ` ${currency(c.raw)}` },
                  },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    grid: { color: '#edf1ed' },
                    border: { display: false },
                    ticks: {
                      font: { size: 11 },
                      color: '#7e8c82',
                      callback: (v) =>
                        v >= 1000000
                          ? `${(v / 1000000).toFixed(1)} jt`
                          : `${Math.round(v / 1000)} rb`,
                    },
                  },
                  x: {
                    grid: { display: false },
                    border: { display: false },
                    ticks: { font: { size: 11 }, color: '#6e7e73' },
                  },
                },
              }}
            />
          </div>
        </section>

        <section className="rounded-xl border border-[#dce8df] bg-white p-4 shadow-sm">
          <div className="mb-2">
            <h2 className="text-sm font-bold text-[#1c3329]">Penjualan per Kategori</h2>
            <p className="mt-0.5 text-xs text-[#75857a]">Distribusi omzet produk</p>
          </div>
          <div className="relative mx-auto h-32 w-32">
            <Doughnut
              data={{
                labels: categoryNames,
                datasets: [
                  {
                    data: categorySum ? categoryTotals : [42, 32, 14, 12],
                    backgroundColor: ['#235347', '#8eb69b', '#e7b34c', '#d8e6da'],
                    borderWidth: 0,
                    hoverOffset: 4,
                  },
                ],
              }}
              options={{
                cutout: '74%',
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
              }}
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <b className="text-xs font-bold text-[#21372a]">
                {categorySum ? currency(categorySum) : '—'}
              </b>
              <span className="text-[10px] text-[#85948a]">
                {categorySum ? 'omzet' : 'belum ada data'}
              </span>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
            {categoryNames.map((name, i) => (
              <div key={name} className="flex items-center gap-1.5 text-xs text-[#5d6e62]">
                <i
                  className="size-2.5 rounded-full"
                  style={{
                    background: ['#235347', '#8eb69b', '#e7b34c', '#d8e6da'][i],
                  }}
                />
                {name}
                <b className="ml-auto text-[#253b2e]">
                  {categorySum
                    ? `${Math.round((categoryTotals[i] / categorySum) * 100)}%`
                    : '0%'}
                </b>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-[#dce8df] bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#1c3329]">Transaksi Terbaru</h2>
            <p className="mt-0.5 text-xs text-[#75857a]">
              Maksimal 5 transaksi selesai terbaru
            </p>
          </div>
          <NavLink
            to="/transaksi"
            className="flex shrink-0 items-center gap-1 text-xs font-semibold text-[#235347]"
          >
            Lihat transaksi <ArrowUpRight size={15} />
          </NavLink>
        </div>
        <div className="max-h-56 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-[#f8faf8] text-[11px] tracking-wide text-[#6d7c72]">
              <tr>
                {['ORDER ID', 'PELANGGAN', 'TANGGAL & WAKTU', 'ITEM', 'TOTAL', 'STATUS'].map(
                  (x) => (
                    <th className="px-3 py-2.5 font-bold" key={x}>
                      {x}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {recent.length ? (
                recent.map((order) => {
                  const date = new Date(order.completedAt || order.createdAt);
                  return (
                    <tr className="border-b border-[#eef1ee] text-[#4e5f54]" key={order.id}>
                      <td className="px-3 py-2.5 font-bold text-[#24513d]">#{order.id}</td>
                      <td className="px-3 py-2.5">{order.customerName || 'Umum'}</td>
                      <td className="px-3 py-2.5">
                        {date.toLocaleDateString('id-ID')} ·{' '}
                        <span className="text-[#7e8c82]">
                          {date.toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        {order.items.reduce((s, item) => s + item.quantity, 0)} item
                      </td>
                      <td className="px-3 py-2.5 font-bold text-[#254a37]">
                        {currency(total(order))}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-full bg-[#e7f4e9] px-2.5 py-1 text-[11px] font-medium text-[#39804d]">
                          Lunas
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="px-3 py-8 text-center text-xs text-[#7c8a80]">
                    Belum ada transaksi selesai. Transaksi yang dibayar akan tampil di sini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
