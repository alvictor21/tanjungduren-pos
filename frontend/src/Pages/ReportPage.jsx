import { useMemo, useState } from 'react';
import { CalendarDays, FileDown, Eye, Pencil, X, Search } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { usePOS } from '../context';
import SyncButton from '../Components/SyncButton';

const money = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0);
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const idFor = (type, key) => `RPT-${type.toUpperCase()}-${key.replaceAll('-', '')}`;
const dayName = (date) => date.toLocaleDateString('id-ID', { weekday: 'long' });

function itemNetPrice(item) {
  const discount = Number(item.itemDiscount) || 0;
  return item.discountType === 'idr'
    ? Math.max(0, item.unitPrice - discount)
    : Math.max(0, item.unitPrice * (1 - discount / 100));
}

export default function ReportPage() {
  const { orders, total, categories: productCategories, products } = usePOS();
  const currentYear = new Date().getFullYear();
  const [granularity, setGranularity] = useState('daily');
  const [month, setMonth] = useState(new Date().getMonth());
  const [year, setYear] = useState(currentYear);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [notes, setNotes] = useState(() => {
    try { return JSON.parse(localStorage.getItem('td-report-notes')) || {}; } catch { return {}; }
  });
  const completed = useMemo(() => orders.filter((order) => order.status === 'completed'), [orders]);
  const years = useMemo(() => {
    const values = completed.map((order) => new Date(order.completedAt || order.createdAt).getFullYear());
    const earliest = values.length ? Math.min(...values) : currentYear;
    return Array.from({ length: Math.max(1, currentYear - earliest + 1) }, (_, index) => earliest + index).reverse();
  }, [completed, currentYear]);

  const rows = useMemo(() => {
    const periods = granularity === 'daily'
      ? Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, index) => {
          const date = new Date(year, month, index + 1);
          return { key: dateKey(date), date, label: date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) };
        })
      : granularity === 'monthly'
        ? Array.from({ length: 12 }, (_, index) => ({
            key: `${year}-${String(index + 1).padStart(2, '0')}`,
            date: new Date(year, index, 1),
            label: new Date(year, index, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
          }))
        : Array.from({ length: year - (years.length ? Math.min(...years) : year) + 1 }, (_, index) => {
            const reportYear = (years.length ? Math.min(...years) : year) + index;
            return { key: String(reportYear), date: new Date(reportYear, 0, 1), label: String(reportYear) };
          });
    return periods.map((period) => {
      const matchedOrders = completed.filter((order) => {
        const date = new Date(order.completedAt || order.createdAt);
        if (granularity === 'daily') return dateKey(date) === period.key;
        if (granularity === 'monthly') return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}` === period.key;
        return String(date.getFullYear()) === period.key;
      });
      return {
        ...period,
        id: idFor(granularity === 'daily' ? 'H' : granularity === 'monthly' ? 'B' : 'T', period.key),
        orders: matchedOrders,
        revenue: matchedOrders.reduce((sum, order) => sum + total(order), 0),
        transactionCount: matchedOrders.length,
      };
    });
  }, [completed, granularity, month, year, total, years]);

  const getDetails = (row) => {
    const categories = new Map();
    row.orders.forEach((order) => {
      const rawSubtotal = order.items.reduce((sum, item) => sum + itemNetPrice(item) * item.quantity, 0);
      const afterOrderDiscount = rawSubtotal * (1 - (Number(order.discount) || 0) / 100);
      const grandTotal = total(order);
      order.items.forEach((item) => {
        const productCategoryId = item.categoryId || products.find((product) => product.id === item.productId)?.categoryId;
        const category = item.categoryName || productCategories.find((entry) => entry.id === productCategoryId)?.name || productCategoryId || 'Lainnya';
        const entry = categories.get(category) || { name: category, revenue: 0, cogs: 0, quantity: 0 };
        const lineNet = itemNetPrice(item) * item.quantity * (1 - (Number(order.discount) || 0) / 100);
        // Allocate the paid total proportionally so category revenue reconciles with the transaction total.
        const allocatedRevenue = rawSubtotal && afterOrderDiscount ? lineNet / afterOrderDiscount * grandTotal : 0;
        entry.revenue += allocatedRevenue;
        entry.cogs += (Number(item.costPrice) || 0) * item.quantity;
        entry.quantity += item.quantity;
        categories.set(category, entry);
      });
    });
    const categoryRows = [...categories.values()].map((category) => ({ ...category, profit: category.revenue - category.cogs }));
    return { categoryRows, revenue: categoryRows.reduce((sum, category) => sum + category.revenue, 0), cogs: categoryRows.reduce((sum, category) => sum + category.cogs, 0), profit: categoryRows.reduce((sum, category) => sum + category.profit, 0) };
  };

  const formatPeriod = (row) => granularity === 'daily' ? `${dayName(row.date)}, ${row.label}` : row.label;
  const selectedDetails = selected ? getDetails(selected) : null;
  const exportPdf = () => {
    if (!selected || !selectedDetails) return;
    const doc = new jsPDF();
    doc.setFontSize(17); doc.text('Laporan Penjualan - Tanjung Duren POS', 14, 18);
    doc.setFontSize(10); doc.text(`ID Laporan: ${selected.id}`, 14, 26); doc.text(`Periode: ${formatPeriod(selected)}`, 14, 32);
    doc.text(`Pendapatan: ${money(selectedDetails.revenue)}  |  Keuntungan: ${money(selectedDetails.profit)}`, 14, 39);
    autoTable(doc, { startY: 46, head: [['Kategori', 'Jumlah Item', 'Pendapatan', 'Keuntungan']], body: selectedDetails.categoryRows.map((row) => [row.name, String(row.quantity), money(row.revenue), money(row.profit)]), foot: [['TOTAL', String(selectedDetails.categoryRows.reduce((sum, row) => sum + row.quantity, 0)), money(selectedDetails.revenue), money(selectedDetails.profit)]], headStyles: { fillColor: [35, 83, 71] }, footStyles: { fillColor: [238, 245, 239], textColor: [22, 56, 50], fontStyle: 'bold' }, styles: { fontSize: 8 } });
    autoTable(doc, { startY: doc.lastAutoTable.finalY + 8, head: [['ID Transaksi', 'Pelanggan', 'Item', 'Total']], body: selected.orders.map((order) => [order.id, order.customerName || 'Umum', String(order.items.reduce((sum, item) => sum + item.quantity, 0)), money(total(order))]), headStyles: { fillColor: [35, 83, 71] }, styles: { fontSize: 8 } });
    doc.save(`${selected.id}.pdf`);
  };
  const exportXlsx = async () => {
    if (!selected || !selectedDetails) return;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Tanjung Duren POS';
    const summary = workbook.addWorksheet('Ringkasan');
    summary.addRows([['LAPORAN PENJUALAN'], ['ID Laporan', selected.id], ['Periode', formatPeriod(selected)], ['Pendapatan', selectedDetails.revenue], ['Keuntungan', selectedDetails.profit], ['Jumlah transaksi', selected.transactionCount]]);
    summary.getRow(1).font = { bold: true, size: 16, color: { argb: 'FF235347' } };
    summary.getColumn(1).width = 24; summary.getColumn(2).width = 34; summary.getColumn(2).numFmt = '"Rp" #,##0';
    const categorySheet = workbook.addWorksheet('Penjualan Kategori');
    categorySheet.addRow(['Kategori', 'Jumlah Item', 'Pendapatan', 'Keuntungan']);
    selectedDetails.categoryRows.forEach((row) => categorySheet.addRow([row.name, row.quantity, row.revenue, row.profit]));
    categorySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; categorySheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF235347' } };
    categorySheet.columns = [{ width: 24 }, { width: 16 }, { width: 20, style: { numFmt: '"Rp" #,##0' } }, { width: 20, style: { numFmt: '"Rp" #,##0' } }];
    const transactionSheet = workbook.addWorksheet('Transaksi');
    transactionSheet.addRow(['ID Transaksi', 'Pelanggan', 'Tanggal Pembayaran', 'Jumlah Item', 'Total']);
    selected.orders.forEach((order) => transactionSheet.addRow([order.id, order.customerName || 'Umum', new Date(order.completedAt || order.createdAt).toLocaleString('id-ID'), order.items.reduce((sum, item) => sum + item.quantity, 0), total(order)]));
    transactionSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; transactionSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF235347' } };
    transactionSheet.columns = [{ width: 20 }, { width: 24 }, { width: 27 }, { width: 16 }, { width: 20, style: { numFmt: '"Rp" #,##0' } }];
    const buffer = await workbook.xlsx.writeBuffer();
    const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const link = document.createElement('a'); link.href = url; link.download = `${selected.id}.xlsx`; link.click(); URL.revokeObjectURL(url);
  };
  const saveNote = () => {
    const next = { ...notes, [editing.id]: editing.note.trim() };
    setNotes(next); localStorage.setItem('td-report-notes', JSON.stringify(next)); setEditing(null);
  };

  return <section className="min-h-full bg-[#F5F8F5] p-4 sm:p-6">
    <header className="mb-5 flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#71907A]">Analisis bisnis</p><h1 className="mt-1 text-2xl font-extrabold text-[#163832]">Laporan</h1><p className="mt-1 text-sm text-[#708176]">Rekap penjualan berdasarkan transaksi yang sudah lunas.</p></div><SyncButton/></header>
    <div className="mb-4 flex flex-wrap items-center gap-2"><label className="flex h-10 items-center gap-2 rounded-lg border border-[#D7E4DA] bg-white px-3 text-[#64796A]"><Search size={15}/><select aria-label="Jenis laporan" value={granularity} onChange={(event) => setGranularity(event.target.value)} className="bg-transparent text-sm outline-none"><option value="daily">Harian</option><option value="monthly">Bulanan</option><option value="yearly">Tahunan</option></select></label><label className="flex h-10 items-center gap-2 rounded-lg border border-[#D7E4DA] bg-white px-3 text-[#64796A]"><CalendarDays size={15}/>{granularity === 'daily' && <select aria-label="Bulan laporan" value={month} onChange={(event) => setMonth(Number(event.target.value))} className="bg-transparent text-sm outline-none">{Array.from({ length: 12 }, (_, index) => <option key={index} value={index}>{new Date(2000, index, 1).toLocaleDateString('id-ID', { month: 'long' })}</option>)}</select>}<select aria-label="Tahun laporan" value={year} onChange={(event) => setYear(Number(event.target.value))} className="bg-transparent text-sm outline-none">{years.map((value) => <option key={value} value={value}>{value}</option>)}</select></label></div>
    <div className="max-h-[560px] overflow-auto rounded-xl border border-[#E2EAE3] bg-white"><table className="w-full min-w-[850px] text-left text-sm"><thead className="sticky top-0 z-10 bg-[#F0F6F1] text-xs uppercase tracking-wide text-[#64796A]"><tr><th className="px-4 py-3">Hari</th><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">ID Laporan</th><th className="px-4 py-3">Pendapatan</th><th className="px-4 py-3">Keuntungan</th><th className="px-4 py-3">Jumlah Transaksi</th><th className="px-4 py-3">Aksi</th></tr></thead><tbody>{rows.map((row) => { const detail = getDetails(row); return <tr key={row.key} className="border-t border-[#EDF1ED] text-[#354B3C]"><td className="px-4 py-3">{granularity === 'daily' ? dayName(row.date) : granularity === 'monthly' ? 'Bulanan' : 'Tahunan'}</td><td className="px-4 py-3">{row.label}</td><td className="px-4 py-3 font-semibold">{row.id}</td><td className="px-4 py-3 font-semibold">{money(row.revenue)}</td><td className="px-4 py-3 font-semibold">{money(detail.profit)}</td><td className="px-4 py-3">{row.transactionCount}</td><td className="px-4 py-3"><div className="flex gap-2"><button type="button" onClick={() => setSelected(row)} title="Lihat detail laporan" aria-label={`Lihat detail ${row.id}`} className="grid size-8 place-items-center rounded-lg bg-[#E8F2EA] text-[#235347] hover:bg-[#D9EADD]"><Eye size={16}/></button><button type="button" onClick={() => setEditing({ id: row.id, note: notes[row.id] || '' })} title="Edit catatan laporan" aria-label={`Edit laporan ${row.id}`} className="grid size-8 place-items-center rounded-lg bg-[#FFF4D9] text-[#A67514] hover:bg-[#F9EBC8]"><Pencil size={15}/></button></div></td></tr>; })}</tbody></table></div>
    {!rows.some((row) => row.transactionCount > 0) && <p className="mt-3 text-xs text-[#819087]">Belum ada transaksi lunas pada periode ini. Baris periode tetap ditampilkan agar rekap harian/bulanan/tahunan konsisten.</p>}
    {selected && selectedDetails && <div className="fixed inset-0 z-50 grid place-items-center bg-[#071D18]/55 p-4" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}><section role="dialog" aria-modal="true" className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"><header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold text-[#789080]">Detail laporan</p><h2 className="mt-1 text-xl font-extrabold text-[#163832]">{selected.id}</h2><p className="mt-1 text-sm text-[#708176]">{formatPeriod(selected)}</p>{notes[selected.id] && <p className="mt-2 text-xs text-[#748579]">Catatan: {notes[selected.id]}</p>}</div><div className="flex items-center gap-2"><button type="button" onClick={exportPdf} className="flex h-9 items-center gap-1.5 rounded-lg border border-[#D7E4DA] px-3 text-xs font-bold text-[#235347] hover:bg-[#F0F6F1]"><FileDown size={15}/>Export PDF</button><button type="button" onClick={exportXlsx} className="flex h-9 items-center gap-1.5 rounded-lg bg-[#235347] px-3 text-xs font-bold text-white hover:bg-[#163832]"><FileDown size={15}/>Export XLSX</button><button aria-label="Tutup detail" onClick={() => setSelected(null)} className="rounded-lg p-2 text-[#748579] hover:bg-[#F0F6F1]"><X size={19}/></button></div></header>
      <div className="my-4 grid gap-3 sm:grid-cols-2"><Summary label="Pendapatan" value={money(selectedDetails.revenue)}/><Summary label="Keuntungan" value={money(selectedDetails.profit)}/></div>
      <h3 className="mb-2 text-sm font-bold text-[#163832]">Penjualan berdasarkan kategori</h3><div className="overflow-x-auto rounded-lg border border-[#E2EAE3]"><table className="w-full min-w-[440px] text-left text-xs"><thead className="bg-[#F0F6F1] text-[#64796A]"><tr><th className="px-3 py-2.5">Kategori</th><th className="px-3 py-2.5">Jumlah item</th><th className="px-3 py-2.5">Pendapatan kategori</th><th className="px-3 py-2.5">Keuntungan</th></tr></thead><tbody>{selectedDetails.categoryRows.map((category) => <tr key={category.name} className="border-t border-[#EDF1ED]"><td className="px-3 py-2.5 font-semibold">{category.name}</td><td className="px-3 py-2.5">{category.quantity}</td><td className="px-3 py-2.5">{money(category.revenue)}</td><td className="px-3 py-2.5 font-semibold">{money(category.profit)}</td></tr>)}</tbody></table>{!selectedDetails.categoryRows.length && <p className="p-5 text-center text-xs text-[#87958A]">Tidak ada transaksi pada periode ini.</p>}</div>
      <h3 className="mb-2 mt-4 text-sm font-bold text-[#163832]">Transaksi dalam laporan ({selected.transactionCount})</h3><div className="max-h-48 space-y-2 overflow-y-auto">{selected.orders.map((order) => <div key={order.id} className="flex justify-between rounded-lg bg-[#F7FAF7] px-3 py-2 text-xs"><span>#{order.id} · {order.customerName || 'Umum'}</span><b>{money(total(order))}</b></div>)}</div>
    </section></div>}
    {editing && <div className="fixed inset-0 z-50 grid place-items-center bg-[#071D18]/55 p-4" onMouseDown={(event) => event.target === event.currentTarget && setEditing(null)}><section role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between"><div><h2 className="text-lg font-bold text-[#163832]">Edit catatan laporan</h2><p className="mt-1 text-xs text-[#748579]">{editing.id} · Catatan hanya untuk keperluan administrasi.</p></div><button aria-label="Tutup" onClick={() => setEditing(null)} className="rounded-lg p-2 text-[#748579] hover:bg-[#F0F6F1]"><X size={18}/></button></div><textarea autoFocus rows="4" maxLength={300} value={editing.note} onChange={(event) => setEditing({ ...editing, note: event.target.value })} placeholder="Tambahkan catatan untuk laporan ini..." className="mt-4 w-full resize-y rounded-lg border border-[#D7E4DA] p-3 text-sm text-[#163832] outline-none focus:border-[#4B9EF4]"/><div className="mt-4 flex justify-end gap-2"><button onClick={() => setEditing(null)} className="rounded-lg border border-[#D7E4DA] px-4 py-2 text-sm font-semibold text-[#64796A]">Batal</button><button onClick={saveNote} className="rounded-lg bg-[#235347] px-4 py-2 text-sm font-bold text-white">Simpan catatan</button></div></section></div>}
  </section>;
}

function Summary({ label, value }) { return <div className="rounded-xl bg-[#F4F8F4] p-3"><p className="text-xs text-[#748579]">{label}</p><b className="mt-1 block text-sm text-[#163832]">{value}</b></div>; }
