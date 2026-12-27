import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Boxes, ChevronRight, FolderKanban, Package, Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import Swal from 'sweetalert2';
import { usePOS } from '../context';
import SyncButton from '../Components/SyncButton';

const money = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const inputClass = 'mt-1.5 h-10 w-full rounded-lg border border-[#D7E4DA] bg-white px-3 text-sm text-[#163832] outline-none focus:border-[#4B9EF4]';

export function ProductCategoryHub() {
  const branches = [
    { to: '/pengaturan/produk-kategori/produk', label: 'Menu Produk', detail: 'Tambah dan kelola produk, harga, kategori, serta foto.', Icon: Package, tint: 'bg-[#E8F2EA] text-[#235347]' },
    { to: '/pengaturan/produk-kategori/kategori', label: 'Menu Kategori', detail: 'Kelola kategori dan lihat jumlah produk di setiap kategori.', Icon: FolderKanban, tint: 'bg-[#FFF4D9] text-[#A67514]' },
  ];
  return <section className="min-h-full bg-[#F5F8F5] p-4 sm:p-6"><Link to="/pengaturan" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#607766] hover:text-[#235347]"><ArrowLeft size={16}/>Kembali ke Pengaturan</Link><header className="mb-6"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#71907A]">Pengaturan katalog</p><h1 className="mt-1 text-2xl font-extrabold text-[#163832]">Produk &amp; Kategori</h1><p className="mt-1 text-sm text-[#708176]">Pilih bagian katalog yang ingin dikelola.</p></header><div className="grid gap-4 md:grid-cols-2">{branches.map(({ to, label, detail, Icon, tint })=><Link key={to} to={to} className="group flex min-h-44 items-start gap-4 rounded-2xl border border-[#E2EAE3] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#BBD4C1] hover:shadow-md"><span className={`grid size-12 shrink-0 place-items-center rounded-xl ${tint}`}><Icon size={23}/></span><span className="min-w-0 flex-1"><span className="flex items-center justify-between font-bold text-[#163832]">{label}<ChevronRight size={18} className="text-[#94A398] group-hover:translate-x-0.5 group-hover:text-[#235347]"/></span><span className="mt-2 block text-sm leading-relaxed text-[#748579]">{detail}</span></span></Link>)}</div></section>;
}

export function ProductManagementPage() {
  const { products, categories, addProduct, updateProduct, deleteProduct } = usePOS();
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyProduct());
  const visible = useMemo(() => products.filter((product) => `${product.name} ${product.id} ${categories.find((category) => category.id === product.categoryId)?.name || ''}`.toLowerCase().includes(query.trim().toLowerCase())), [products, categories, query]);
  const openAdd = () => { setForm(emptyProduct()); setModal('add'); };
  const openEdit = (product) => { setForm({ ...product, price: String(product.price), costPrice: String(product.costPrice) }); setModal('edit'); };
  const close = () => setModal(null);
  const submit = async (event) => {
    event.preventDefault();
    const payload = { name: form.name.trim(), categoryId: form.categoryId, costPrice: Number(form.costPrice), price: Number(form.price), image: form.image || '' };
    if (!payload.name || !payload.categoryId || payload.price < 0 || payload.costPrice < 0) return;
    try {
      if (modal === 'edit') await updateProduct(form.id, payload); else await addProduct(payload);
      close();
      Swal.fire({ icon: 'success', title: modal === 'edit' ? 'Produk diperbarui' : 'Produk ditambahkan', timer: 1400, showConfirmButton: false });
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Gagal menyimpan produk', text: error.response?.data?.message || 'Periksa koneksi atau isian produk.' });
    }
  };
  const remove = async (product) => {
    const result = await Swal.fire({ title: 'Hapus produk?', text: `${product.name} akan dihapus dari katalog.`, icon: 'warning', showCancelButton: true, confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal', confirmButtonColor: '#d63628' });
    if (!result.isConfirmed) return;
    try {
      await deleteProduct(product.id);
      Swal.fire({ icon: 'success', title: 'Produk dihapus', timer: 1200, showConfirmButton: false });
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Gagal menghapus produk', text: error.response?.data?.message || 'Coba lagi.' });
    }
  };
  const uploadImage = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { Swal.fire({ icon: 'error', title: 'File harus berupa gambar' }); return; }
    const reader = new FileReader(); reader.onload = () => setForm((current) => ({ ...current, image: reader.result })); reader.readAsDataURL(file);
  };

  return <section className="min-h-full bg-[#F5F8F5] p-4 sm:p-6"><BackLink/><header className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#71907A]">Manajemen katalog</p><h1 className="mt-1 text-2xl font-extrabold text-[#163832]">Produk</h1><p className="mt-1 text-sm text-[#708176]">Kelola data produk yang tersedia di POS.</p></div><div className="flex gap-2"><SyncButton/><button onClick={openAdd} className="flex h-10 items-center gap-2 rounded-lg bg-[#235347] px-4 text-sm font-bold text-white hover:bg-[#163832]"><Plus size={17}/>Tambah Produk Baru</button></div></header>
    <div className="mb-4 grid gap-3 sm:grid-cols-[220px_1fr]"><div className="flex items-center gap-3 rounded-xl border border-[#E2EAE3] bg-white p-4"><span className="grid size-10 place-items-center rounded-lg bg-[#E8F2EA] text-[#235347]"><Package size={20}/></span><div><p className="text-xs text-[#748579]">Jumlah produk saat ini</p><b className="text-lg text-[#163832]">{products.length}</b></div></div><label className="flex h-full min-h-16 items-center gap-2 rounded-xl border border-[#D7E4DA] bg-white px-4 text-[#789080]"><Search size={17}/><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Cari nama produk, ID, atau kategori..." aria-label="Cari produk" className="w-full bg-transparent text-sm text-[#163832] outline-none"/></label></div>
    <div className="max-h-[560px] overflow-auto rounded-xl border border-[#E2EAE3] bg-white"><table className="w-full min-w-[820px] text-left text-sm"><thead className="sticky top-0 z-10 bg-[#F0F6F1] text-xs uppercase tracking-wide text-[#64796A]"><tr><th className="px-4 py-3">Produk ID</th><th className="px-4 py-3">Nama Produk</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">HPP / COGS</th><th className="px-4 py-3">Harga Jual</th><th className="px-4 py-3">Aksi</th></tr></thead><tbody>{visible.map((product)=><tr key={product.id} className="border-t border-[#EDF1ED] text-[#354B3C]"><td className="px-4 py-3 text-xs font-semibold">{product.code || product.id}</td><td className="px-4 py-3"><div className="flex items-center gap-2.5">{product.image?<img src={product.image} alt="" className="size-9 rounded-lg object-cover"/>:<span className="grid size-9 place-items-center rounded-lg bg-[#EDF4EE] text-[#235347]"><Package size={16}/></span>}<span className="font-semibold">{product.name}</span></div></td><td className="px-4 py-3">{categories.find((category)=>category.id===product.categoryId)?.name||'—'}</td><td className="px-4 py-3">{money(product.costPrice)}</td><td className="px-4 py-3 font-semibold">{money(product.price)} <span className="text-[11px] font-normal text-[#819087]">({Math.round(product.price/1000)}K)</span></td><td className="px-4 py-3"><div className="flex gap-2"><button onClick={()=>openEdit(product)} aria-label={`Edit ${product.name}`} title="Edit" className="grid size-8 place-items-center rounded-lg bg-[#FFF4D9] text-[#A67514] hover:bg-[#F9EBC8]"><Pencil size={15}/></button><button onClick={()=>remove(product)} aria-label={`Hapus ${product.name}`} title="Hapus" className="grid size-8 place-items-center rounded-lg bg-[#FCE9E7] text-[#C13B31] hover:bg-[#F8D7D4]"><Trash2 size={15}/></button></div></td></tr>)}</tbody></table>{!visible.length&&<div className="p-10 text-center text-sm text-[#87958A]">Produk tidak ditemukan.</div>}</div>
    {modal&&<div className="fixed inset-0 z-50 grid place-items-center bg-[#071D18]/55 p-4" onMouseDown={(event)=>event.target===event.currentTarget&&close()}><form onSubmit={submit} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"><header className="mb-4 flex items-start justify-between"><div><h2 className="text-xl font-bold text-[#163832]">{modal==='edit'?'Edit Produk':'Tambah Produk Baru'}</h2>{modal==='edit'&&<p className="mt-1 text-xs text-[#748579]">ID: {form.code || form.id}</p>}</div><button type="button" aria-label="Tutup" onClick={close} className="rounded-lg p-2 text-[#748579] hover:bg-[#F0F6F1]"><X size={19}/></button></header><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-[#526B59] sm:col-span-2">Nama Produk<input required maxLength={100} value={form.name} onChange={(event)=>setForm({...form,name:event.target.value})} className={inputClass} placeholder="Contoh: Es Kopi Susu"/></label><label className="text-xs font-semibold text-[#526B59] sm:col-span-2">Kategori Produk<select required value={form.categoryId} onChange={(event)=>setForm({...form,categoryId:event.target.value})} className={inputClass}><option value="">Pilih kategori</option>{categories.map((category)=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label className="text-xs font-semibold text-[#526B59]">HPP / COGS (Rp)<input required type="number" min="0" step="1" value={form.costPrice} onChange={(event)=>setForm({...form,costPrice:event.target.value})} className={inputClass} placeholder="0"/></label><label className="text-xs font-semibold text-[#526B59]">Harga Jual (Rp)<input required type="number" min="0" step="1" value={form.price} onChange={(event)=>setForm({...form,price:event.target.value})} className={inputClass} placeholder="15000"/><span className="mt-1 block font-normal text-[#87958A]">Ditampilkan di POS sebagai {Number(form.price)?`${Math.round(Number(form.price)/1000)}K`:'—'}.</span></label><div className="text-xs font-semibold text-[#526B59] sm:col-span-2">Foto Produk<label className="mt-1.5 flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#BBD4C1] bg-[#F7FAF7] px-3 py-2 text-sm font-medium text-[#526B59] hover:bg-[#F0F6F1]"><Upload size={17}/>{form.image?'Ganti foto produk':'Upload foto produk'}<input type="file" accept="image/*" onChange={(event)=>uploadImage(event.target.files?.[0])} className="hidden"/></label>{form.image&&<img src={form.image} alt="Preview produk" className="mt-2 h-28 w-full rounded-lg object-cover"/>}</div></div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={close} className="h-10 rounded-lg border border-[#D7E4DA] px-4 text-sm font-semibold text-[#64796A]">Batal</button><button type="submit" className="h-10 rounded-lg bg-[#235347] px-5 text-sm font-bold text-white">{modal==='edit'?'Simpan Perubahan':'Tambah Produk'}</button></div></form></div>}
  </section>;
}

export function CategoryManagementPage() {
  const { categories, products, addCategory, updateCategory, deleteCategory } = usePOS();
  const [modal, setModal] = useState(null);
  const [name, setName] = useState('');
  const openAdd = () => { setName(''); setModal({ type: 'add' }); };
  const openEdit = (category) => { setName(category.name); setModal({ type: 'edit', category }); };
  const submit = async (event) => {
    event.preventDefault(); const cleanName = name.trim(); if (!cleanName) return;
    try {
      if (modal.type === 'edit') await updateCategory(modal.category.id, cleanName); else await addCategory(cleanName);
      setModal(null); Swal.fire({ icon: 'success', title: modal.type === 'edit' ? 'Kategori diperbarui' : 'Kategori ditambahkan', timer: 1400, showConfirmButton: false });
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Gagal menyimpan kategori', text: error.response?.data?.message || 'Periksa koneksi atau nama kategori.' });
    }
  };
  const remove = async (category) => {
    const count = products.filter((product) => product.categoryId === category.id).length;
    if (count) { await Swal.fire({ icon: 'warning', title: 'Kategori masih digunakan', text: `Pindahkan atau hapus ${count} produk di kategori ini terlebih dahulu.` }); return; }
    const result = await Swal.fire({ title: 'Hapus kategori?', text: `Kategori ${category.name} akan dihapus.`, icon: 'warning', showCancelButton: true, confirmButtonText: 'Ya, hapus', cancelButtonText: 'Batal', confirmButtonColor: '#d63628' });
    if (result.isConfirmed) {
      try { await deleteCategory(category.id); Swal.fire({ icon: 'success', title: 'Kategori dihapus', timer: 1200, showConfirmButton: false }); }
      catch (error) { Swal.fire({ icon: 'error', title: 'Gagal menghapus kategori', text: error.response?.data?.message || 'Coba lagi.' }); }
    }
  };
  return <section className="min-h-full bg-[#F5F8F5] p-4 sm:p-6"><BackLink/><header className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#71907A]">Manajemen katalog</p><h1 className="mt-1 text-2xl font-extrabold text-[#163832]">Kategori</h1><p className="mt-1 text-sm text-[#708176]">Kelola pengelompokan produk di POS.</p></div><div className="flex gap-2"><SyncButton/><button onClick={openAdd} className="flex h-10 items-center gap-2 rounded-lg bg-[#235347] px-4 text-sm font-bold text-white hover:bg-[#163832]"><Plus size={17}/>Tambah Kategori Baru</button></div></header><div className="mb-4 flex max-w-xs items-center gap-3 rounded-xl border border-[#E2EAE3] bg-white p-4"><span className="grid size-10 place-items-center rounded-lg bg-[#FFF4D9] text-[#A67514]"><Boxes size={20}/></span><div><p className="text-xs text-[#748579]">Jumlah kategori</p><b className="text-lg text-[#163832]">{categories.length}</b></div></div><div className="max-h-[560px] overflow-auto rounded-xl border border-[#E2EAE3] bg-white"><table className="w-full min-w-[700px] text-left text-sm"><thead className="sticky top-0 z-10 bg-[#F0F6F1] text-xs uppercase tracking-wide text-[#64796A]"><tr><th className="px-4 py-3">No.</th><th className="px-4 py-3">Nama Kategori</th><th className="px-4 py-3">Kategori ID</th><th className="px-4 py-3">Jumlah Produk</th><th className="px-4 py-3">Aksi</th></tr></thead><tbody>{categories.map((category,index)=>{const count=products.filter((product)=>product.categoryId===category.id).length;return <tr key={category.id} className="border-t border-[#EDF1ED] text-[#354B3C]"><td className="px-4 py-3">{index+1}</td><td className="px-4 py-3 font-semibold">{category.name}</td><td className="px-4 py-3 text-xs">{category.code || category.id}</td><td className="px-4 py-3">{count}</td><td className="px-4 py-3"><div className="flex gap-2"><button onClick={()=>openEdit(category)} aria-label={`Edit ${category.name}`} title="Edit" className="grid size-8 place-items-center rounded-lg bg-[#FFF4D9] text-[#A67514] hover:bg-[#F9EBC8]"><Pencil size={15}/></button><button onClick={()=>remove(category)} aria-label={`Hapus ${category.name}`} title="Hapus" className="grid size-8 place-items-center rounded-lg bg-[#FCE9E7] text-[#C13B31] hover:bg-[#F8D7D4]"><Trash2 size={15}/></button></div></td></tr>})}</tbody></table>{!categories.length&&<div className="p-10 text-center text-sm text-[#87958A]">Belum ada kategori.</div>}</div>{modal&&<div className="fixed inset-0 z-50 grid place-items-center bg-[#071D18]/55 p-4" onMouseDown={(event)=>event.target===event.currentTarget&&setModal(null)}><form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"><header className="flex items-start justify-between"><div><h2 className="text-lg font-bold text-[#163832]">{modal.type==='edit'?'Edit Kategori':'Tambah Kategori Baru'}</h2>{modal.type==='edit'&&<p className="mt-1 text-xs text-[#748579]">ID: {modal.category.id}</p>}</div><button type="button" aria-label="Tutup" onClick={()=>setModal(null)} className="rounded-lg p-2 text-[#748579] hover:bg-[#F0F6F1]"><X size={18}/></button></header><label className="mt-4 block text-xs font-semibold text-[#526B59]">Nama Kategori<input required maxLength={60} autoFocus value={name} onChange={(event)=>setName(event.target.value)} className={inputClass} placeholder="Contoh: Minuman"/></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={()=>setModal(null)} className="h-10 rounded-lg border border-[#D7E4DA] px-4 text-sm font-semibold text-[#64796A]">Batal</button><button type="submit" className="h-10 rounded-lg bg-[#235347] px-5 text-sm font-bold text-white">Simpan</button></div></form></div>}</section>;
}

function emptyProduct() { return { name: '', categoryId: '', costPrice: '', price: '', image: '' }; }
function BackLink() { return <Link to="/pengaturan/produk-kategori" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#607766] hover:text-[#235347]"><ArrowLeft size={16}/>Kembali ke Produk &amp; Kategori</Link>; }
