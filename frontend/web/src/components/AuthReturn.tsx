import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { useAuth, takeRememberedNext } from '../lib/auth';

/** Read Supabase's "#error=…&error_code=…" from an email link once, before anything clears the hash. */
const linkError = (() => {
  if (typeof window === 'undefined') return null;
  const h = new URLSearchParams(window.location.hash.slice(1));
  const code = h.get('error_code') || (h.get('error') ? 'error' : null);
  if (code) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return code;
})();

/**
 * Runs after someone comes back from an email link:
 * 1. sends them on to where they signed up from (e.g. the partner application);
 * 2. replaces Supabase's raw "otp_expired" error with plain words.
 */
export default function AuthReturn() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [closed, setClosed] = useState(false);
  const notice = linkError && !loading && !closed ? (user ? 'used' : 'expired') : null;

  useEffect(() => {
    if (loading) return;
    if (!user) return;
    const next = takeRememberedNext();
    if (next && (pathname === '/' || pathname === '/account') && next !== pathname) navigate(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user]);

  if (!notice) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-3 z-[200] mx-auto flex max-w-xl items-start gap-3 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-line">
      {notice === 'used' ? <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" /> : <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />}
      <div className="min-w-0 flex-1 text-[14px] text-ink">
        {notice === 'used' ? (
          <><b>Your email is already confirmed and you are logged in.</b> That link had already been used, so you can ignore it.</>
        ) : (
          <><b>This email link has expired or was already used.</b> If you already confirmed your email, just <Link to="/login" onClick={() => setClosed(true)} className="font-semibold text-[#1A5FA8] underline">log in</Link>. Otherwise sign up again to get a new link.</>
        )}
      </div>
      <button type="button" onClick={() => setClosed(true)} aria-label="Close" className="rounded-lg p-1 text-muted hover:bg-canvas"><X className="h-5 w-5" /></button>
    </div>
  );
}
