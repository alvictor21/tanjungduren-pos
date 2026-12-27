import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, List, Search, X, ClipboardList, Clock3, CheckCircle2, CircleDashed } from 'lucide-react';
import { usePOS } from '../context';
import SyncButton from '../Components/SyncButton';

const money = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0);
const statusMeta = {
  active: { label: 'Aktif', className: 'bg-emerald-100 text-emerald-800', Icon: CircleDashed },
  saved: { label: 'Tersimpan', className: 'bg-amber-100 text-amber-800', Icon: CircleDashed },
  completed: { label: 'Selesai', className: 'bg-blue-100 text-blue-800', Icon: CheckCircle2 },
};
const dateLabel = (value) => value ? new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '-';

export default function OrderPage() {
  const { orders, total, setActiveId } = usePOS();
  const navigate = useNavigate();
  const [view, setView] = useState('cards');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const filtered = useMemo(() => orders.filter((order) => {
    const matchesStatus = filter === 'all' || order.status === filter;
    const text = `${order.id} ${order.customerName || ''} ${order.items.map((item) => item.productName).join(' ')}`.toLowerCase();
    return matchesStatus && text.includes(query.trim().toLowerCase());
  }), [orders, filter, query]);

  const openOrder = (order) => {
    if (['active', 'saved'].includes(order.status)) setActiveId(order.id);
    setSelected(order);
  };

  return (
    <section className="min-h-full bg-[#F5F8F5] p-4 sm:p-6">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#71907A]">Manajemen pesanan</p><h1 className="mt-1 text-2xl font-extrabold text-[#163832]">Semua Order</h1><p className="mt-1 text-sm text-[#708176]">Pantau nota aktif dan riwayat order dari seluruh status.</p></div>
        <div className="flex items-center gap-2"><SyncButton/><div className="rounded-xl bg-white px-4 py-3 text-sm shadow-sm"><span className="text-[#748579]">Total order </span><b className="ml-1 text-[#163832]">{orders.length}</b></div></div>
      </header>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="flex h-10 min-w-[210px] flex-1 items-center gap-2 rounded-lg border border-[#D7E4DA] bg-white px-3 text-[#789080] sm:max-w-sm"><Search size={16}/><input aria-label="Cari order" placeholder="Cari ID, pelanggan, menu..." value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm text-[#163832] outline-none"/></label>
        <div className="flex rounded-lg border border-[#D7E4DA] bg-white p-1">{[['all','Semua'],['active','Aktif'],['saved','Tersimpan'],['completed','Selesai']].map(([key,label])=><button key={key} onClick={()=>setFilter(key)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${filter===key?'bg-[#235347] text-white':'text-[#64796A] hover:bg-[#F0F6F1]'}`}>{label}{key==='all'?` (${orders.length})`: ` (${orders.filter(o=>o.status===key).length})`}</button>)}</div>
        <div className="ml-auto flex rounded-lg border border-[#D7E4DA] bg-white p-1"><button aria-label="Tampilan kartu" onClick={()=>setView('cards')} className={`grid size-8 place-items-center rounded-md ${view==='cards'?'bg-[#E5F0E7] text-[#235347]':'text-[#75877A]'}`}><LayoutGrid size={17}/></button><button aria-label="Tampilan tabel" onClick={()=>setView('table')} className={`grid size-8 place-items-center rounded-md ${view==='table'?'bg-[#E5F0E7] text-[#235347]':'text-[#75877A]'}`}><List size={17}/></button></div>
      </div>
      {!filtered.length ? <div className="rounded-2xl border border-dashed border-[#C8D9CC] bg-white py-16 text-center text-sm text-[#748579]">Tidak ada order yang cocok dengan pencarian atau filter.</div> : view === 'cards' ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{filtered.map(order=>{const status=statusMeta[order.status]||statusMeta.active; const Icon=status.Icon; const qty=order.items.reduce((sum,item)=>sum+item.quantity,0); return <article key={order.id} className="rounded-2xl border border-[#E2EAE3] bg-white p-4 shadow-[0_2px_10px_rgba(20,56,40,.06)]"><div className="flex items-start justify-between gap-2"><div className="flex items-center gap-3"><div className="grid size-11 place-items-center rounded-xl bg-[#E5F0E7] text-sm font-bold text-[#235347]">{(order.customerName||'U').slice(0,2).toUpperCase()}</div><div><h2 className="font-bold text-[#163832]">{order.customerName||'Umum'}</h2><p className="text-xs text-[#7A8A7E]">#{order.id}</p></div></div><span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${status.className}`}><Icon size={13}/>{status.label}</span></div><div className="mt-3 flex justify-between border-b border-[#EDF1ED] pb-3 text-xs text-[#748579]"><span className="flex items-center gap-1"><Clock3 size={13}/>{dateLabel(order.createdAt)}</span><span>{qty} item</span></div><div className="min-h-[76px] py-2">{order.items.length ? order.items.slice(0,3).map(item=><div key={item.productId} className="flex justify-between py-1 text-xs text-[#455A4B]"><span className="truncate pr-3">{item.productName} <span className="text-[#89968C]">×{item.quantity}</span></span><span>{money(item.unitPrice*item.quantity)}</span></div>) : <p className="pt-3 text-xs italic text-[#9AA69D]">Belum ada item</p>}{order.items.length>3&&<p className="pt-1 text-[11px] text-[#87958A]">+{order.items.length-3} item lainnya</p>}</div><div className="flex items-center justify-between border-t border-[#EDF1ED] pt-3"><span className="text-xs text-[#748579]">Total</span><b className="text-sm text-[#163832]">{money(total(order))}</b></div><button onClick={()=>openOrder(order)} className="mt-3 h-9 w-full rounded-lg bg-[#EEF4EF] text-xs font-bold text-[#235347] transition hover:bg-[#DCEBDF]">Lihat detail{['active','saved'].includes(order.status)?' · Buka di POS':''}</button></article>})}</div> : <div className="max-h-[560px] overflow-auto rounded-xl border border-[#E2EAE3] bg-white"><table className="w-full min-w-[680px] text-left text-sm"><thead className="sticky top-0 z-10 bg-[#F0F6F1] text-xs uppercase tracking-wide text-[#64796A]"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Pelanggan</th><th className="px-4 py-3">Waktu</th><th className="px-4 py-3">Item</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr></thead><tbody>{filtered.map(order=>{const s=statusMeta[order.status]||statusMeta.active;return <tr key={order.id} className="border-t border-[#EDF1ED] text-[#354B3C]"><td className="px-4 py-3 font-semibold">#{order.id}</td><td className="px-4 py-3">{order.customerName||'Umum'}</td><td className="px-4 py-3 text-xs">{dateLabel(order.createdAt)}</td><td className="px-4 py-3">{order.items.reduce((n,i)=>n+i.quantity,0)}</td><td className="px-4 py-3 font-semibold">{money(total(order))}</td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${s.className}`}>{s.label}</span></td><td className="px-4 py-3"><button onClick={()=>openOrder(order)} className="font-bold text-[#235347] hover:underline">Detail</button></td></tr>})}</tbody></table></div>}
      {selected && <div className="fixed inset-0 z-50 grid place-items-center bg-[#071D18]/55 p-4" onMouseDown={e=>e.target===e.currentTarget&&setSelected(null)}><section role="dialog" aria-modal="true" className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"><header className="flex items-start justify-between"><div><p className="text-xs font-semibold text-[#789080]">Rincian order</p><h2 className="mt-1 text-xl font-extrabold text-[#163832]">#{selected.id}</h2><p className="mt-1 text-sm text-[#708176]">{selected.customerName||'Umum'} · {dateLabel(selected.createdAt)}</p></div><button aria-label="Tutup detail" onClick={()=>setSelected(null)} className="rounded-lg p-2 text-[#748579] hover:bg-[#F0F6F1]"><X size={19}/></button></header><div className="my-4 space-y-2">{selected.items.length?selected.items.map(item=><div key={item.productId} className="flex justify-between rounded-lg bg-[#F7FAF7] px-3 py-2 text-sm"><span>{item.productName} × {item.quantity}</span><b>{money(item.unitPrice*item.quantity)}</b></div>):<p className="py-5 text-center text-sm text-[#87958A]">Order ini belum memiliki item.</p>}</div><div className="flex justify-between border-t border-[#E5EDE6] pt-3 font-bold text-[#163832]"><span>Total</span><span>{money(total(selected))}</span></div>{['active','saved'].includes(selected.status)&&<button onClick={()=>{setActiveId(selected.id); setSelected(null); navigate('/pos');}} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#235347] py-2.5 text-sm font-bold text-white"><ClipboardList size={16}/>Order dipilih di POS</button>}</section></div>}
    </section>
  );
}
