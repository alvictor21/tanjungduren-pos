import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';
import { usePOS } from '../context';

export default function SyncButton({ className = '' }) {
  const { refresh } = usePOS();
  const [syncing, setSyncing] = useState(false);
  const sync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await refresh();
      await Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Data berhasil disinkronkan', showConfirmButton: false, timer: 1600, timerProgressBar: true });
    } catch (error) {
      await Swal.fire({ icon: 'error', title: 'Sinkronisasi gagal', text: error.response?.data?.message || 'Periksa koneksi ke server lalu coba lagi.', confirmButtonColor: '#235347' });
    } finally {
      setSyncing(false);
    }
  };
  return <button type="button" onClick={sync} disabled={syncing} title="Sinkronkan data terbaru dari server" aria-label="Sinkronkan data" className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#D7E4DA] bg-white px-3 text-sm font-semibold text-[#235347] transition hover:bg-[#F0F6F1] disabled:cursor-wait disabled:opacity-60 ${className}`}><RefreshCw size={16} className={syncing ? 'animate-spin' : ''}/><span>{syncing ? 'Menyinkronkan...' : 'Sinkronkan'}</span></button>;
}
