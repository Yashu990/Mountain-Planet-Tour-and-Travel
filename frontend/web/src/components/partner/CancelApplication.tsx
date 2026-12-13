import { useState } from 'react';
import { XCircle, Loader2 } from 'lucide-react';
import { cancelApplication, type Partner } from '../../lib/partner';
import { errorText } from '../../lib/supabase';

/** "Cancel application" with a clear confirm step. After cancelling, the page shows the start form again. */
export default function CancelApplication({ partner, onDone, full = true }: { partner: Partner; onDone: () => void; full?: boolean }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true); setError('');
    try { await cancelApplication(partner); setAsking(false); onDone(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`${full ? 'w-full justify-center' : ''} inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50`}>
        <XCircle className="h-4 w-4" /> Cancel this application
      </button>
    );
  }
  return (
    <div role="alertdialog" aria-labelledby="cancel-title" className="rounded-xl bg-red-50 p-4 ring-1 ring-red-200">
      <b id="cancel-title" className="block text-ink">Cancel your application?</b>
      <p className="mt-1 text-sm text-ink-soft">Your details and uploaded documents for <b>{partner.business_name}</b> will be deleted. You can start a new application straight away, for example as a different type of business.</p>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={go} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Yes, cancel it</button>
        <button type="button" onClick={() => setAsking(false)} disabled={busy} className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line">No, keep it</button>
      </div>
    </div>
  );
}
