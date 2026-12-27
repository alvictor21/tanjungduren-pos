import { useMemo, useState } from 'react';
import {
  Check,
  ClipboardList,
  Coffee,
  CupSoda,
  Grid2X2,
  IceCreamBowl,
  Minus,
  Pencil,
  Plus,
  Save,
  Search,
  ShoppingBasket,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { usePOS } from '../context';
import Swal from 'sweetalert2';
import SyncButton from '../Components/SyncButton';

const formatMoney = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0);

const categoryIcons = {
  all: Grid2X2,
  drink: CupSoda,
  snack: ShoppingBasket,
  dessert: IceCreamBowl,
  food: Coffee,
};

const cardTints = [
  'bg-[#f5ebc9]',
  'bg-[#e6efe5]',
  'bg-[#f4e8dd]',
  'bg-[#edf1ed]',
  'bg-[#f1e8ef]',
  'bg-[#e9edf4]',
];

function ProductCard({ product, index, onSelect }) {
  const [failed, setFailed] = useState(false);
  const initials = product.name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#A5B9AB] bg-white p-2 text-center shadow-[0_2px_6px_rgba(11,43,38,0.12)] transition hover:-translate-y-0.5 hover:border-[#235347] hover:shadow-md"
    >
      <div
        className={`relative grid h-[108px] w-full place-items-center overflow-hidden rounded-lg ${
          cardTints[index % cardTints.length]
        }`}
      >
        {!failed ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-1 text-[#235347]">
            <span className="text-2xl font-extrabold tracking-tight">{initials}</span>
            <span className="text-[10px] font-medium tracking-wide text-[#5a7562]">
              FOTO PRODUK
            </span>
          </div>
        )}
      </div>

      <span className="mt-2.5 block w-full truncate px-1 text-[13px] font-bold leading-snug text-[#14241B]">
        {product.name}
      </span>
      <span className="mt-0.5 mb-0.5 text-[13px] font-bold text-[#E5A93B]">
        {Math.round(product.price / 1000)}K
      </span>
    </button>
  );
}

function PaymentModal({ order, onClose }) {
  const { pay, total } = usePOS();
  const [complete, setComplete] = useState(false);

  const handleConfirm = async () => {
    if (complete) return onClose();
    try {
      await pay(order.id);
      setComplete(true);
    } catch (error) {
      const message = error.response?.data?.message || error.response?.data?.errors?.stock?.[0] || 'Pembayaran gagal. Silakan coba lagi.';
      await Swal.fire({ icon: 'error', title: 'Pembayaran gagal', text: message, confirmButtonColor: '#235347' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#071d18]/60 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal"
          className="absolute right-4 top-4 rounded-lg p-1 text-[#7f8c82] hover:bg-[#f1f5f1]"
        >
          <X size={20} />
        </button>

        <div className="mb-3 grid size-11 place-items-center rounded-xl bg-[#e9f2eb] text-[#235347]">
          <Wallet size={22} />
        </div>

        <h2 className="text-lg font-bold text-[#172b24]">
          {complete ? 'Pembayaran Berhasil' : 'Konfirmasi Pembayaran'}
        </h2>
        <p className="mt-1 text-sm text-[#6b7d70]">
          {complete
            ? 'Transaksi telah disimpan ke riwayat transaksi.'
            : 'Pastikan ringkasan pesanan sudah sesuai sebelum menyelesaikan pembayaran.'}
        </p>

        <div className="my-5 grid grid-cols-2 gap-3 rounded-xl bg-[#f5f8f5] p-4 text-sm">
          <span className="text-[#6b7d70]">Order ID</span>
          <b className="text-right text-[#172b24]">#{order.id}</b>
          <span className="text-[#6b7d70]">Pelanggan</span>
          <b className="text-right text-[#172b24]">{order.customerName || 'Umum'}</b>
          <span className="text-[#6b7d70]">Jumlah item</span>
          <b className="text-right text-[#172b24]">
            {order.items.reduce((s, i) => s + i.quantity, 0)} item
          </b>
          <b className="border-t border-dashed border-[#cfdcd2] pt-3 text-[#172b24]">
            Harga Total
          </b>
          <b className="border-t border-dashed border-[#cfdcd2] pt-3 text-right text-base text-[#235347]">
            {formatMoney(total(order))}
          </b>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#235347] text-sm font-semibold text-white transition hover:bg-[#163832]"
        >
          {complete ? (
            <>
              <Check size={17} /> Selesai
            </>
          ) : (
            <>
              Konfirmasi Pembayaran <Check size={17} />
            </>
          )}
        </button>
      </section>
    </div>
  );
}

export default function POS() {
  const {
    products,
    categories,
    orders,
    activeId,
    setActiveId,
    create,
    add,
    update,
    remove,
    deleteOrder,
    clear,
    subtotal,
    total,
    setOrders,
  } = usePOS();

  const [categoryId, setCategoryId] = useState('all');
  const [search, setSearch] = useState('');
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [showNotaMenu, setShowNotaMenu] = useState(false);
  const [editName, setEditName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [discountItem, setDiscountItem] = useState(null);
  const [discountDraft, setDiscountDraft] = useState('');
  const [discountType, setDiscountType] = useState('percent');

  const activeOrders = useMemo(
    () => orders.filter((o) => ['active', 'saved'].includes(o.status)),
    [orders]
  );
  const current = activeOrders.find((o) => o.id === activeId) || null;

  const visibleProducts = products.filter(
    (p) =>
      (categoryId === 'all' || p.categoryId === categoryId) &&
      p.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const totalQty = current?.items.reduce((s, i) => s + i.quantity, 0) || 0;

  const handleAddProduct = async (product) => {
    try { await add(product); }
    catch (error) { Swal.fire({ icon: 'error', title: 'Produk gagal ditambahkan', text: error.response?.data?.message || 'Periksa koneksi ke server.' }); }
  };

  const handleCustomerEdit = () => {
    if (!current) return;
    if (editName) {
      setOrders((os) =>
        os.map((o) =>
          o.id === current.id
            ? { ...o, customerName: draftName.trim() || 'Umum' }
            : o
        )
      );
      setEditName(false);
    } else {
      setDraftName(current.customerName || 'Umum');
      setEditName(true);
    }
  };

  const updateOrderField = (field, value) => {
    if (!current) return;
    const numeric = Math.max(0, Math.min(100, Number(value) || 0));
    setOrders((os) =>
      os.map((o) => (o.id === current.id ? { ...o, [field]: numeric } : o))
    );
  };

  const handleSaveDraft = async () => {
    if (!current) return;
    const savedId = current.orderNumber || current.id;
    try {
      await clear(current.id);
      setEditName(false);
      setSavedNotice(`Nota #${savedId} tersimpan · siap untuk nota berikutnya`);
      setTimeout(() => setSavedNotice(''), 2500);
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Nota gagal disimpan', text: error.response?.data?.message || 'Koneksi ke server bermasalah.' });
    }
  };

  const saveItemDiscount = () => {
    if (!current || !discountItem) return;
    const value = Math.max(0, Number(discountDraft) || 0);
    const capped = discountType === 'percent' ? Math.min(100, value) : value;
    setOrders((os) => os.map((order) => order.id !== current.id ? order : {
      ...order,
      items: order.items.map((item) => item.productId === discountItem.productId
        ? { ...item, itemDiscount: capped, discountType: discountType === 'idr' ? 'idr' : 'percent' }
        : item),
    }));
    setDiscountItem(null);
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#DAF1DE]">
      {/* Left area: Categories + Product Grid */}
      <section className="flex min-w-0 flex-1 flex-col gap-3 p-3.5">
        <div className="grid shrink-0 grid-cols-5 gap-3">
          {[{ id: 'all', name: 'Semua Produk' }, ...categories].map((category) => {
            const Icon = categoryIcons[category.id] || Grid2X2;
            const active = categoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                className={`flex h-[84px] flex-col items-center justify-center gap-1.5 rounded-lg border px-2 text-center shadow-[0_2px_6px_rgba(11,43,38,0.12)] transition ${
                  active
                    ? 'border-[#D1931D] bg-[#E5A93B] text-white'
                    : 'border-[#D5E4D8] bg-white text-[#0B2B26] hover:bg-[#f4fbf5]'
                }`}
              >
                <Icon size={26} strokeWidth={2} />
                <span className="line-clamp-2 text-xs font-semibold leading-tight">
                  {category.name}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-[#BBD4C1] bg-[#F7FCF8] p-3.5 shadow-[0_3px_10px_rgba(11,43,38,0.12)]">
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#3f5d4b]">
              {visibleProducts.length} Produk Tersedia
            </span>
            <div className="flex items-center gap-2">
            <SyncButton className="h-9 px-2.5 text-xs" />
            <label className="flex h-9 w-64 items-center gap-2 rounded-lg border border-[#CFE0D3] bg-white px-3 text-[#6B8273] focus-within:border-[#235347]">
              <Search size={16} />
              <input
                type="text"
                aria-label="Cari produk"
                placeholder="Cari menu atau produk..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-xs text-[#163832] outline-none placeholder:text-[#96a99c]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-[#7e9284] hover:text-[#163832]"
                >
                  <X size={14} />
                </button>
              )}
            </label>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-4 content-start gap-3 overflow-y-auto pr-1">
            {visibleProducts.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onSelect={handleAddProduct}
              />
            ))}
            {!visibleProducts.length && (
              <div className="col-span-4 py-16 text-center text-sm text-[#6d8273]">
                Produk tidak ditemukan. Coba kata kunci lain.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Right area: Nota / Order Panel */}
      <aside className="flex h-full w-[356px] shrink-0 flex-col border-l border-[#749B80] bg-[#8EB69B]">
        {/* Header Nota */}
        <div className="relative flex shrink-0 items-center justify-between gap-2 px-3.5 py-3 text-white">
          <div className="min-w-0">
            <h2 className="truncate text-[18px] font-bold leading-tight tracking-tight">
              {current ? `#${current.orderNumber || current.id}` : 'Belum Ada Nota'}
            </h2>
            {editName && current ? (
              <input
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={handleCustomerEdit}
                onKeyDown={(e) => e.key === 'Enter' && handleCustomerEdit()}
                className="mt-1 w-36 rounded bg-white px-2 py-0.5 text-xs font-medium text-[#163832] outline-none"
              />
            ) : (
              <p className="mt-0.5 truncate text-xs font-medium text-white/95">
                {current ? current.customerName || 'Umum' : 'Klik + Tambah Nota Baru'}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {activeOrders.length > 0 ? (
              <button
                type="button"
                onClick={() => setShowNotaMenu((v) => !v)}
                className="flex h-9 items-center gap-1.5 rounded-md bg-[#4B9EF4] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#368CE6]"
              >
                <ClipboardList size={16} />
                <span>{activeOrders.length} Nota</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  create();
                  setShowNotaMenu(false);
                }}
                className="flex h-9 items-center gap-1.5 rounded-md bg-[#4B9EF4] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#368CE6]"
              >
                <Plus size={16} />
                <span>Tambah Nota Baru</span>
              </button>
            )}

            {current && (
              <>
                <button
                  type="button"
                  title="Hapus nota"
                  aria-label="Hapus nota"
                  onClick={async () => {
                    const result = await Swal.fire({
                      title: 'Hapus nota?',
                      text: `Nota #${current.id} akan dihapus dan tidak bisa dipulihkan.`,
                      icon: 'warning',
                      showCancelButton: true,
                      confirmButtonText: 'Ya, hapus',
                      cancelButtonText: 'Batal',
                      confirmButtonColor: '#d63628',
                      cancelButtonColor: '#718477',
                    });
                    if (result.isConfirmed) {
                      try {
                        await deleteOrder(current.id);
                        setEditName(false);
                        Swal.fire({ title: 'Nota dihapus', icon: 'success', timer: 1400, showConfirmButton: false });
                      } catch (error) {
                        Swal.fire({ icon: 'error', title: 'Gagal menghapus nota', text: error.response?.data?.message || 'Coba lagi.' });
                      }
                    }
                  }}
                  className="grid size-9 place-items-center rounded-md bg-[#EB4335] text-white shadow-sm transition hover:bg-[#D63628]"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
                <button
                  type="button"
                  title="Edit nama pelanggan"
                  aria-label="Edit nama pelanggan"
                  onClick={handleCustomerEdit}
                  className="grid size-9 place-items-center rounded-md bg-[#F4A623] text-white shadow-sm transition hover:bg-[#DF9415]"
                >
                  {editName ? <Save size={17} /> : <Pencil size={17} />}
                </button>
              </>
            )}
          </div>

          {/* Active Nota Overlay */}
          {showNotaMenu && activeOrders.length > 0 && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#071d18]/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && setShowNotaMenu(false)}>
              <section role="dialog" aria-modal="true" className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-[#F7FCF8] p-5 text-[#163832] shadow-2xl">
                <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Nota POS</h2><p className="mt-1 text-sm text-[#708176]">Pilih nota untuk melanjutkan pesanan.</p></div><button type="button" aria-label="Tutup daftar nota" onClick={() => setShowNotaMenu(false)} className="rounded-lg p-2 text-[#708176] hover:bg-white"><X size={20}/></button></div>
                <div className="grid gap-3 sm:grid-cols-2">{activeOrders.map((order) => <button key={order.id} type="button" onClick={() => { setActiveId(order.id); setShowNotaMenu(false); setEditName(false); }} className={`rounded-xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${order.id === current?.id ? 'border-[#4B9EF4] ring-2 ring-[#4B9EF4]/20' : 'border-[#DCE8DE]'}`}><div className="flex items-start justify-between"><div><div className="font-bold">#{order.orderNumber || order.id}</div><div className="mt-1 text-sm text-[#687B6D]">{order.customerName || 'Umum'}</div></div><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${order.status === 'saved' ? 'bg-[#FFF4D9] text-[#A67514]' : 'bg-[#E5F3E9] text-[#235347]'}`}>{order.status === 'saved' ? 'Tersimpan' : 'Aktif'}</span></div><div className="mt-4 flex justify-between border-t border-[#EDF1ED] pt-3 text-xs text-[#708176]"><span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} item</span><b className="text-sm text-[#163832]">{formatMoney(total(order))}</b></div></button>)}</div>
                <button type="button" onClick={() => { create(); setShowNotaMenu(false); setEditName(false); }} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4B9EF4] py-3 text-sm font-bold text-white hover:bg-[#368CE6]"><Plus size={17}/>Tambah Nota Baru</button>
              </section>
            </div>
          )}
        </div>

        {/* Table Header */}
        <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_82px_88px] items-center border-y border-[#BBD4C1] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#163832]">
          <span>Produk</span>
          <span className="text-center">QTY</span>
          <span className="text-right">Harga</span>
        </div>

        {/* Items List */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-white px-3.5 py-2">
          {current ? (
            current.items.length > 0 ? (
              current.items.map((item) => (
                <div
                  key={item.productId}
                  className="grid grid-cols-[minmax(0,1fr)_82px_88px] items-center gap-1.5 border-b border-[#E5EFE7] py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-[#163832]">
                      {item.productName}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#556B5D]">
                      {item.itemDiscount > 0 && <span className="mr-1 text-[#89968C] line-through">Rp {item.unitPrice.toLocaleString('id-ID')}</span>}
                      <span className={item.itemDiscount > 0 ? 'font-semibold text-[#235347]' : ''}>Rp {(item.discountType === 'idr' ? Math.max(0, item.unitPrice - (Number(item.itemDiscount) || 0)) : item.unitPrice * (1 - (Number(item.itemDiscount) || 0) / 100)).toLocaleString('id-ID')}</span>
                      {item.itemDiscount > 0 && <span className="ml-1 text-[10px] text-[#718477]">/ item</span>}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <button
                        type="button"
                        title="Atur diskon item"
                        aria-label={`Atur diskon ${item.productName}`}
                        onClick={() => {
                          setDiscountItem(item);
                          setDiscountDraft(String(item.itemDiscount || 0));
                          setDiscountType(item.discountType === 'idr' ? 'idr' : 'percent');
                        }}
                        className="text-[#E5A93B] hover:text-[#c78b1e]"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        title="Hapus produk"
                        onClick={() => remove(current.id, item.productId)}
                        className="text-[#E5A93B] hover:text-[#EB4335]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      aria-label={`Kurangi ${item.productName}`}
                      onClick={() => update(current.id, item.productId, -1)}
                      className="grid size-6 place-items-center rounded-full border border-[#5B7263] text-[#163832] transition hover:bg-[#edf5ee]"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="min-w-4 text-center text-[13px] font-bold text-[#163832]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah ${item.productName}`}
                      onClick={() => update(current.id, item.productId, 1)}
                      className="grid size-6 place-items-center rounded-full border border-[#5B7263] text-[#163832] transition hover:bg-[#edf5ee]"
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <div className="text-right text-[13px] font-semibold text-[#163832]">
                    Rp {((item.discountType === 'idr' ? Math.max(0, item.unitPrice - (Number(item.itemDiscount) || 0)) : item.unitPrice * (1 - (Number(item.itemDiscount) || 0) / 100)) * item.quantity).toLocaleString('id-ID')}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex h-full flex-col items-center justify-center px-4 text-center text-xs text-[#6B8273]">
                <p className="font-medium">Nota masih kosong.</p>
                <p className="mt-1">Klik produk di sebelah kiri untuk menambahkan ke nota ini.</p>
              </div>
            )
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-xs text-[#6B8273]">
              <p>Belum ada nota aktif.</p>
              <button
                type="button"
                onClick={create}
                className="flex items-center gap-1.5 rounded-lg bg-[#4B9EF4] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#368CE6]"
              >
                <Plus size={15} /> + Tambah Nota Baru
              </button>
            </div>
          )}
        </div>

        {/* Summary Card + Pay & Save Buttons */}
        <div className="shrink-0 space-y-2.5 bg-[#8EB69B] p-2.5">
          {savedNotice && (
            <div className="rounded-lg bg-[#0B2B26] px-3 py-1.5 text-center text-xs font-medium text-white">
              {savedNotice}
            </div>
          )}

          <div className="space-y-2 rounded-xl border border-[#729B7F] bg-white px-3.5 py-3 text-[13px] text-[#163832] shadow-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">Harga</span>
              <span className="font-semibold">
                {formatMoney(current ? subtotal(current) : 0)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-medium">Diskon (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                placeholder="Diskon..."
                disabled={!current}
                value={current?.discount || ''}
                onChange={(e) => updateOrderField('discount', e.target.value)}
                className="w-20 rounded-md bg-[#EEF2EF] px-2 py-1 text-center text-xs text-[#34483a] outline-none placeholder:text-[#9AA89E] disabled:opacity-60"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="font-medium">PPN (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                placeholder="PPN..."
                disabled={!current}
                value={current?.tax || ''}
                onChange={(e) => updateOrderField('tax', e.target.value)}
                className="w-20 rounded-md bg-[#EEF2EF] px-2 py-1 text-center text-xs text-[#34483a] outline-none placeholder:text-[#9AA89E] disabled:opacity-60"
              />
            </div>

            <div className="flex items-center justify-between border-t border-dashed border-[#D3E0D6] pt-2 font-bold text-[#0B2B26]">
              <span>Harga Total</span>
              <span className="text-sm">{formatMoney(current ? total(current) : 0)}</span>
            </div>
          </div>

          <div className="grid grid-cols-[1.55fr_1fr] gap-2">
            <button
              type="button"
              disabled={!totalQty}
              onClick={() => current && setPaymentOrder(current)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#C6935B] bg-[#E8BA84] py-2.5 text-white shadow-sm transition hover:bg-[#DFA96C] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <ShoppingBasket size={20} />
              <span className="text-xs font-bold">
                Bayar {formatMoney(current ? total(current) : 0)}
              </span>
            </button>

            <button
              type="button"
              disabled={!current}
              onClick={handleSaveDraft}
              className="flex flex-col items-center justify-center gap-1 rounded-xl border border-[#7C67C2] bg-[#9E8BDF] py-2.5 text-white shadow-sm transition hover:bg-[#8B76D1] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Save size={20} />
              <span className="text-xs font-bold">Simpan</span>
            </button>
          </div>
        </div>
      </aside>

      {discountItem && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#071d18]/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && setDiscountItem(null)}>
          <section role="dialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between"><div><h2 className="text-lg font-bold text-[#163832]">Diskon Item</h2><p className="mt-1 text-sm text-[#708176]">{discountItem.productName} · harga satuan {formatMoney(discountItem.unitPrice)}</p></div><button type="button" aria-label="Tutup" onClick={() => setDiscountItem(null)} className="rounded-lg p-1 text-[#708176] hover:bg-[#F0F6F1]"><X size={19}/></button></div>
            <div className="mt-4 rounded-xl bg-[#F4F8F4] p-1"><div className="grid grid-cols-2 gap-1"><button type="button" onClick={() => setDiscountType('percent')} className={`rounded-lg py-2 text-sm font-semibold ${discountType === 'percent' ? 'bg-white text-[#235347] shadow-sm' : 'text-[#718477]'}`}>Persen (%)</button><button type="button" onClick={() => setDiscountType('idr')} className={`rounded-lg py-2 text-sm font-semibold ${discountType === 'idr' ? 'bg-white text-[#235347] shadow-sm' : 'text-[#718477]'}`}>Nominal (IDR)</button></div></div>
            <label className="mt-4 block text-xs font-semibold text-[#526B59]">Diskon {discountType === 'idr' ? 'per item (Rp)' : '(%)'}<input autoFocus type="number" min="0" max={discountType === 'percent' ? 100 : undefined} value={discountDraft} onChange={(e) => setDiscountDraft(e.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-[#D7E4DA] px-3 text-sm text-[#163832] outline-none focus:border-[#4B9EF4]"/></label>
            <p className="mt-2 text-xs text-[#748579]">Diskon diterapkan ke harga setiap item, lalu dikalikan jumlahnya.</p>
            <div className="mt-5 flex gap-2"><button type="button" onClick={() => { setDiscountDraft('0'); setDiscountType('percent'); setTimeout(saveItemDiscount, 0); }} className="h-10 flex-1 rounded-lg border border-[#D7E4DA] text-sm font-semibold text-[#64796A]">Hapus diskon</button><button type="button" onClick={saveItemDiscount} className="h-10 flex-1 rounded-lg bg-[#235347] text-sm font-bold text-white hover:bg-[#163832]">Simpan</button></div>
          </section>
        </div>
      )}
      {paymentOrder && (
        <PaymentModal
          order={paymentOrder}
          onClose={() => setPaymentOrder(null)}
        />
      )}
    </div>
  );
}
