import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { errMsg } from '../api/client';
import { LogoMark } from '../components/Logo';

const ROLES = [
  { id: 'candidate', label: 'Candidate' },
  { id: 'provider', label: 'Provider' },
] as const;

type RoleId = (typeof ROLES)[number]['id'];

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [role, setRole] = useState<RoleId>('candidate');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [repeat, setRepeat] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (creating && pass !== repeat) return setErr('Passwords do not match. Please type them again.');
    if (creating && (!pass.trim() || new TextEncoder().encode(pass).length > 72)) {
      return setErr('Choose a password with at least 12 characters and at most 72 bytes. Some symbols use multiple bytes.');
    }
    setBusy(true);
    setErr('');
    try {
      const handle = email.trim();
      const account = creating || handle.includes('@') ? handle : handle + '@mock.invalid';
      const me = await login(account, pass, creating ? role : undefined);
      nav(me.role === 'ADMIN' ? '/admin' : me.role === 'PROVIDER' ? '/provider' : '/candidate');
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--na-surface)] lg:flex-row">
      {/* Form panel: top on mobile, right half on desktop */}
      <main className="flex flex-1 items-center justify-center bg-[var(--na-surface)] px-6 py-10 sm:px-10 lg:order-2 lg:px-16">
        <div className="w-full max-w-[400px]">
          {/* Mobile brand header — establishes brand recognition before sign-in */}
          <div className="mb-6 flex items-center justify-between border-b border-[var(--na-border)] pb-4 lg:hidden">
            <LogoMark height={34} />
            <span className="text-[length:var(--na-text-caption)] font-medium text-[var(--na-ink-secondary)]">
              Practice portal
            </span>
          </div>

          {/* Desktop logo mark on light surface */}
          <div className="mb-6 hidden lg:block">
            <LogoMark height={36} />
          </div>

          <h1 className="font-display text-[length:var(--na-text-h1)] font-semibold leading-[var(--na-leading-tight)] tracking-tight text-[var(--na-ink-primary)]">
            {creating ? 'Create a practice account' : 'Sign in'}
          </h1>
          <p className="mt-1 text-[length:var(--na-text-body-sm)] text-[var(--na-ink-secondary)]">
            This is a simulation. Use a made-up username and a unique password. Never enter real student or employer information.
          </p>

          {creating && <div
            role="group" hidden={!creating}
            aria-label="Account role"
            className="mt-6 grid grid-cols-2 gap-1 rounded-[var(--na-radius-md)] bg-[var(--na-well)] p-1"
          >
            {ROLES.map(r => {
              const active = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"

                  aria-pressed={active}
                  disabled={busy}
                  onClick={() => setRole(r.id)}
                  className={`min-h-[40px] rounded-[var(--na-radius-sm)] px-3 py-2 text-[length:var(--na-text-body-sm)] font-medium transition-[background-color,color] duration-150 active:opacity-90 ${
                    active
                      ? 'bg-[var(--na-surface)] text-[var(--na-ink-primary)] shadow-[var(--na-shadow-sm)]'
                      : 'text-[var(--na-ink-secondary)] hover:text-[var(--na-ink-primary)]'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>}

            <form onInput={() => setErr('')} onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-[length:var(--na-text-caption)] font-medium text-[var(--na-ink-primary)]"
              >
                Username
              </label>
              <input
                id="login-email"
                type="text" autoCapitalize="none" spellCheck={false}
                  pattern={creating ? '[A-Za-z][A-Za-z0-9_]{2,23}' : undefined}
                  title={creating ? '3-24 letters, numbers or underscores. Start with a letter.' : undefined}
                required
                autoComplete="username"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="e.g. river_27"
                className="min-h-[44px] w-full rounded-[var(--na-radius-md)] border border-[var(--na-border-strong)] bg-[var(--na-surface)] px-3.5 py-2.5 text-[16px] text-[var(--na-ink-primary)] placeholder:text-[var(--na-ink-tertiary)] sm:text-[length:var(--na-text-body-md)]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-[length:var(--na-text-caption)] font-medium text-[var(--na-ink-primary)]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={creating ? 12 : undefined}
                  placeholder={creating ? 'At least 12 characters' : undefined}
                  autoComplete={creating ? 'new-password' : 'current-password'}
                  value={pass}
                  onChange={e => setPass(e.target.value)}
                  className="min-h-[44px] w-full rounded-[var(--na-radius-md)] border border-[var(--na-border-strong)] bg-[var(--na-surface)] py-2.5 pl-3.5 pr-11 text-[16px] text-[var(--na-ink-primary)] placeholder:text-[var(--na-ink-tertiary)] sm:text-[length:var(--na-text-body-md)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-[var(--na-radius-md)] text-[var(--na-ink-secondary)] transition-colors duration-150 hover:text-[var(--na-ink-primary)] active:opacity-90"
                >
                  {showPass ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {creating && (
              <label className="block text-sm font-medium" htmlFor="repeat-password">
                Confirm password
                <input id="repeat-password" type="password" required autoComplete="new-password"
                  value={repeat} onChange={e => setRepeat(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[var(--na-radius-md)] border border-[var(--na-border-strong)] bg-[var(--na-surface)] px-3.5 text-base" />
                <span className="mt-1 block text-xs">Save your username and password. This practice portal has no email recovery.</span>
              </label>
            )}
            {err && (
              <p role="alert" className="text-[13.5px] font-medium text-[var(--na-error-text)]">
                {err}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--na-radius-md)] bg-[var(--na-accent)] px-4 py-2.5 text-[length:var(--na-text-body-md)] font-semibold text-[var(--na-ink-primary)] transition-[background-color,opacity] duration-150 hover:bg-[var(--na-accent-hover)] active:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <span>{busy ? 'Please wait...' : creating ? 'Create account' : 'Sign in'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-5 space-y-3 border-t border-[var(--na-border)] pt-4 text-sm">
            <button type="button" disabled={busy} className="font-semibold text-[var(--na-accent)] underline underline-offset-4"
              onClick={() => { setCreating(!creating); setPass(''); setRepeat(''); setShowPass(false); setErr(''); }}>
              {creating ? 'Already registered? Sign in' : 'Create a practice account'}
            </button>
            <p className="text-[var(--na-ink-secondary)]">
              {creating ? (role === 'candidate' ? 'Explore internships and rank your preferences.' : 'Create mock listings and manage capacity. Listings are visible to other visitors.') : 'Your account opens the right workspace automatically.'}
              {' '}Practice accounts are temporary and may be reset.
            </p>
            <a href="https://prshivashish-nextalloc-lab.static.hf.space/" className="inline-block underline underline-offset-4">Explore the allocation algorithm</a>
          </div>
        </div>
      </main>

      {/* Brand panel: below form on mobile, left 44% on desktop */}
      <aside className="flex flex-col justify-between bg-[var(--na-anchor)] px-6 py-10 text-[var(--na-anchor-ink)] sm:px-10 lg:order-1 lg:w-[44%] lg:p-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-[19px] font-bold tracking-tight text-[var(--na-anchor-ink)]">
              NextAlloc
            </span>
            <span className="text-[length:var(--na-text-caption)] font-medium text-[var(--na-anchor-muted)]">
              / Practice
            </span>
          </div>
          <span className="inline-flex items-center rounded-full bg-[var(--na-anchor-2)] px-3 py-1 text-[length:var(--na-text-caption)] font-medium text-[var(--na-anchor-ink)]">
            Simulation only
          </span>
        </div>

        <div className="my-10 max-w-md space-y-6 lg:my-0">
          <div className="space-y-3">
            <h2 className="font-display text-[length:var(--na-text-h1)] font-semibold leading-[var(--na-leading-tight)] tracking-tight text-[var(--na-anchor-ink)] lg:text-[length:var(--na-text-display)]">
              Internship allocation engine.
            </h2>
            <p className="text-[length:var(--na-text-body-md)] leading-[var(--na-leading-relaxed)] text-[var(--na-anchor-muted)]">
              Transparent internship allocation aligning candidate qualifications and preferences with institutional requirements.
            </p>
          </div>

          <dl className="divide-y divide-[var(--na-anchor-2)] border-y border-[var(--na-anchor-2)] text-[length:var(--na-text-body-sm)]">
            <div className="grid grid-cols-[130px_1fr] gap-3 py-3.5">
              <dt className="font-medium text-[var(--na-anchor-ink)]">
                Eligibility
              </dt>
              <dd className="text-[var(--na-anchor-muted)]">
                Explore sample requirements without submitting documents.
              </dd>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-3 py-3.5">
              <dt className="font-medium text-[var(--na-anchor-ink)]">
                Allocation
              </dt>
              <dd className="text-[var(--na-anchor-muted)]">
                See how skills, preferences and limited seats affect a match.
              </dd>
            </div>
            <div className="grid grid-cols-[130px_1fr] gap-3 py-3.5">
              <dt className="font-medium text-[var(--na-anchor-ink)]">
                Governance
              </dt>
              <dd className="text-[var(--na-anchor-muted)]">
                All internships and placements are fictional. No real applications are submitted.
              </dd>
            </div>
          </dl>
        </div>

        <div className="text-[length:var(--na-text-caption)] text-[var(--na-anchor-muted)]">
          NextAlloc Intelligent Allocation & Placement Engine
        </div>
      </aside>
    </div>
  );
}
