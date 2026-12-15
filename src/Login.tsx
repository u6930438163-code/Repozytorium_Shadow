import React, { lazy, Suspense, useState, useEffect } from 'react';
import { Lock } from 'lucide-react';
import { claimOperatorAdminPasscode, ensureOperatorShieldSession, fetchShieldAuthMode, type ShieldAuthMode } from './core/clientShieldSession';

const AuthenticatedApp = lazy(() => import('./App'));

export default function App() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [authMode, setAuthMode] = useState<ShieldAuthMode>('token_required');
  const [minPasscodeLen, setMinPasscodeLen] = useState(12);
  const [adminToken, setAdminToken] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    let active = true;
    const syncAuthMode = () => {
      void fetchShieldAuthMode().then((info) => {
        if (active) {
          setAuthMode(info.mode);
          setMinPasscodeLen(info.minLength);
        }
      });
    };
    const requireAuth = () => {
      if (active) {
        setAuthorized(false);
        syncAuthMode();
      }
    };
    window.addEventListener('shadow:authentication-required', requireAuth);
    void ensureOperatorShieldSession().then(async (session) => {
      if (!active) return;
      if (session) {
        setAuthorized(true);
        setChecking(false);
        return;
      }
      const info = await fetchShieldAuthMode();
      if (active) {
        setAuthMode(info.mode);
        setMinPasscodeLen(info.minLength);
        setAuthorized(false);
        setChecking(false);
      }
    });
    return () => {
      active = false;
      window.removeEventListener('shadow:authentication-required', requireAuth);
    };
  }, []);

  if (authorized) {
    return (
      <Suspense fallback={<p role="status" className="p-6">Ładowanie konsoli Shadow…</p>}>
        <AuthenticatedApp />
      </Suspense>
    );
  }

  if (checking && !adminToken && !confirmPasscode) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200 p-6">
        <div className="rounded-xl border border-slate-800 bg-[#0b1019] px-6 py-4 text-sm">
          Weryfikacja szyfrowanego kanału operatora Shadow…
        </div>
      </main>
    );
  }

  const isClaimFlow = authMode === 'claim_required';

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6">
      <form
        className="w-full max-w-md space-y-4 rounded-xl border border-slate-700 bg-[#0b1019] p-6 shadow-2xl"
        onSubmit={async (event) => {
          event.preventDefault();
          setChecking(true);
          setLoginError('');
          if (isClaimFlow) {
            if (adminToken.trim().length < minPasscodeLen) {
              setChecking(false);
              setLoginError(`Hasło operatora musi mieć co najmniej ${minPasscodeLen} znaków.`);
              return;
            }
            if (adminToken !== confirmPasscode) {
              setChecking(false);
              setLoginError('Wpisane hasła nie są identyczne.');
              return;
            }
            const res = await claimOperatorAdminPasscode(adminToken.trim(), 'Mateusz Mitek');
            setAdminToken('');
            setConfirmPasscode('');
            setChecking(false);
            if (res.ok) {
              setAuthorized(true);
            } else {
              setLoginError(res.error);
              const info = await fetchShieldAuthMode();
              setAuthMode(info.mode);
            }
            return;
          }
          const session = await ensureOperatorShieldSession('Mateusz Mitek', adminToken.trim());
          setAdminToken('');
          setChecking(false);
          setAuthorized(Boolean(session));
          if (!session) {
            setLoginError('Nie udało się uwierzytelnić. Sprawdź hasło operatora lub SHADOW_ADMIN_TOKEN.');
          }
        }}
      >
        <div className="flex items-center gap-2 text-cyan-300">
          <Lock className="w-5 h-5" />
          <h1 className="text-lg font-semibold">
            {isClaimFlow
              ? 'Shadow — konfiguracja hasła operatora'
              : 'Shadow — uwierzytelnienie operatora'}
          </h1>
        </div>
        <p className="text-sm text-slate-300">
          {isClaimFlow
            ? `Zdalny dostęp wymaga jednorazowego utworzenia hasła głównego (min. ${minPasscodeLen} znaków) dla jedynego operatora (Mateusz Mitek).`
            : 'Dostęp zdalny jest chroniony. Wprowadź hasło operatora lub wartość SHADOW_ADMIN_TOKEN z Secrets.'}
        </p>
        <label className="block space-y-1 text-xs text-slate-300">
          <span>{isClaimFlow ? `Nowe hasło operatora (min. ${minPasscodeLen} znaków)` : 'Hasło / Token administratora'}</span>
          <input
            aria-label={isClaimFlow ? 'Nowe hasło operatora' : 'Token administratora'}
            type="password"
            autoComplete={isClaimFlow ? 'new-password' : 'current-password'}
            minLength={isClaimFlow ? minPasscodeLen : 1}
            className="w-full rounded border border-slate-600 bg-slate-900 p-3 text-sm text-slate-100"
            value={adminToken}
            onChange={(event) => setAdminToken(event.target.value)}
          />
        </label>
        {isClaimFlow && (
          <label className="block space-y-1 text-xs text-slate-300">
            <span>Powtórz hasło operatora</span>
            <input
              aria-label="Powtórz hasło operatora"
              type="password"
              autoComplete="new-password"
              minLength={minPasscodeLen}
              className="w-full rounded border border-slate-600 bg-slate-900 p-3 text-sm text-slate-100"
              value={confirmPasscode}
              onChange={(event) => setConfirmPasscode(event.target.value)}
            />
          </label>
        )}
        {loginError && <p role="alert" className="text-sm text-red-300">{loginError}</p>}
        <button
          type="submit"
          disabled={checking || !adminToken.trim() || (isClaimFlow && !confirmPasscode.trim())}
          className="w-full rounded bg-sky-700 hover:bg-sky-600 p-3 text-sm font-medium text-white disabled:opacity-50 cursor-pointer"
        >
          {checking ? 'Sprawdzanie…' : isClaimFlow ? 'Utwórz hasło i otwórz konsolę' : 'Zaloguj'}
        </button>
      </form>
    </main>
  );
}
