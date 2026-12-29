import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient, type Session } from '@supabase/supabase-js'
import { createPortal } from 'react-dom'
import {
  Boxes,
  Check,
  ClipboardCheck,
  Eye,
  EyeOff,
  LayoutDashboard,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  PackageCheck,
  Pencil,
  ReceiptIndianRupee,
  RefreshCw,
  Settings,
  Search,
  Store,
  Trash2,
  Truck,
  X,
  LogOut,
  UserPlus,
  ShieldCheck,
} from 'lucide-react'
import { crmApi } from './services/api/crm'
import { rememberMeStorageKey, saveAccessToken, supabaseAuthStorage } from './services/auth-storage'
import './App.css'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const createSupabaseClient = () =>
  createClient(supabaseUrl!, supabaseAnonKey!, { auth: { storage: supabaseAuthStorage } })
const appGlobal = globalThis as typeof globalThis & {
  __veeraVirukshaSupabase?: ReturnType<typeof createSupabaseClient>
}
const supabase = supabaseUrl && supabaseAnonKey
  ? appGlobal.__veeraVirukshaSupabase ?? createSupabaseClient()
  : null
if (supabase) appGlobal.__veeraVirukshaSupabase = supabase

const nav = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Approvals', icon: ClipboardCheck },
  { label: 'Issue stock', icon: PackageCheck },
  { label: 'Settle', icon: ReceiptIndianRupee },
  { label: 'UPI', icon: ReceiptIndianRupee },
  { label: 'Shops', icon: Store },
  { label: 'Products', icon: Boxes },
  { label: 'Lines', icon: Truck },
  { label: 'Settings', icon: Settings },
]
const dedicatedPages = new Set(['Dashboard', 'Issue stock', 'Lines', 'Products', 'Shops', 'Settings'])

function getPageFromUrl() {
  const requestedPage = new URLSearchParams(window.location.search).get('page')
  return nav.find(({ label }) => label === requestedPage)?.label ?? 'Dashboard'
}

type ApiError = { message?: string }
type Profile = { id: string; full_name?: string; role?: string }
type PersonDraft = {
  profile_code: string
  full_name: string
  role: string
  auth_email: string
  phone: string
  active: boolean
}
type ShopDraft = {
  name: string
  phone: string
  route_id: string
  route_day: string
  route_order: string
  credit_limit: string
  status: string
}
type ProductDraft = {
  name: string
  unit_price: string
  pcs_per_box: string
  buy_qty: string
  free_qty: string
  active: boolean
}

function ActiveSwitch({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <label className="active-switch" title={checked ? `${label} active` : `${label} inactive`}>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span aria-hidden="true" />
    </label>
  )
}

function Dropdown({
  value,
  options,
  placeholder,
  emptyOption,
  onChange,
  ariaLabel,
  className = '',
  preferBelow = false,
}: {
  value: string | number
  options: Array<{ value: string | number; label: string }>
  placeholder?: string
  emptyOption?: string
  onChange: (value: string) => void
  ariaLabel?: string
  className?: string
  preferBelow?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ left: 0, top: 0, width: 220 })
  const selected = options.find((option) => String(option.value) === String(value))

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!(event.target as HTMLElement).closest('.themed-dropdown') && !(event.target as HTMLElement).closest('.themed-dropdown-menu-fixed')) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const estimatedMenuHeight = Math.min(280, 48 + (options.length + (emptyOption ? 1 : 0)) * 36)
    const opensBelow = preferBelow
      ? true
      : rect.bottom + 6 + estimatedMenuHeight <= window.innerHeight - 12
    const menuWidth = Math.max(rect.width, 220)
    const left = rect.left + menuWidth > window.innerWidth - 12
      ? Math.max(12, window.innerWidth - menuWidth - 12)
      : rect.left
    setPosition({
      left,
      top: opensBelow ? rect.bottom + 6 : Math.max(12, rect.top - estimatedMenuHeight - 6),
      width: menuWidth,
    })
    setOpen((current) => !current)
  }

  return (
    <div className={`themed-dropdown ${className}`}>
      <button
        type="button"
        className="themed-dropdown-trigger"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className={!selected ? 'placeholder' : ''}>{selected?.label ?? placeholder}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 7.5 10 12l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && createPortal(
        <div
          className="themed-dropdown-menu themed-dropdown-menu-fixed"
          role="listbox"
          style={{ left: position.left, top: position.top, width: position.width }}
        >
          {emptyOption && (
            <button type="button" role="option" aria-selected={String(value) === ''} className={String(value) === '' ? 'selected' : ''} onClick={() => { onChange(''); setOpen(false) }}>{emptyOption}</button>
          )}
          {options.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={String(option.value) === String(value)}
              className={String(option.value) === String(value) ? 'selected' : ''}
              key={option.value}
              onClick={() => { onChange(String(option.value)); setOpen(false) }}
            >
              {option.label}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  )
}

function PeopleAssignmentPicker({
  routeId,
  routeName,
  people,
  routes,
  lineAssignments,
  onToggle,
}: {
  routeId: string
  routeName: string
  people: any[]
  routes: any[]
  lineAssignments: any[]
  onToggle: (profileId: string, selected: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [position, setPosition] = useState({ left: 0, top: 0, width: 280 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const selectedPeople = people.filter((person) =>
    lineAssignments.some((assignment) => assignment.profile_id === person.id && assignment.route_id === routeId),
  )
  const visiblePeople = people.filter((person) =>
    `${person.full_name ?? ''} ${person.profile_code ?? ''}`.toLowerCase().includes(search.toLowerCase()),
  )

  useEffect(() => {
    if (!open) return
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      if (!event.target.closest('.people-assignment-picker') && !event.target.closest('.people-assignment-menu')) {
        setOpen(false)
        setSearch('')
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        setSearch('')
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const toggleMenu = () => {
    if (open) {
      setOpen(false)
      setSearch('')
      return
    }
    const bounds = triggerRef.current?.getBoundingClientRect()
    if (!bounds) return
    const width = Math.min(Math.max(bounds.width, 280), window.innerWidth - 24)
    const height = Math.min(380, 126 + people.length * 52)
    const left = Math.min(Math.max(12, bounds.left), window.innerWidth - width - 12)
    const top = bounds.bottom + height + 8 <= window.innerHeight - 12
      ? bounds.bottom + 6
      : Math.max(12, bounds.top - height - 6)
    setPosition({ left, top, width })
    setOpen(true)
  }

  return (
    <div className="people-assignment-picker">
      <button
        ref={triggerRef}
        type="button"
        className={`people-picker-trigger ${selectedPeople.length ? 'has-people' : ''}`}
        aria-label={`Assign people to ${routeName}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleMenu}
      >
        {selectedPeople.length ? (
          <span className="people-picker-summary">
            <span className="people-picker-name">{selectedPeople.map((person) => person.full_name ?? 'Unknown person').join(', ')}</span>
          </span>
        ) : (
          <span className="people-picker-placeholder">Assign people</span>
        )}
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 7.5 10 12l4.5-4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && createPortal(
        <div className="people-assignment-menu themed-dropdown-menu-fixed" style={position}>
          <div className="people-assignment-menu-heading">
            <div><strong>Assign people</strong><span>For {routeName}</span></div>
            <span className="people-assignment-selected-count">{selectedPeople.length} selected</span>
          </div>
          <label className="people-assignment-search">
            <Search size={15} aria-hidden="true" />
            <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search people" />
          </label>
          <div className="people-assignment-options" role="listbox" aria-label={`People assigned to ${routeName}`} aria-multiselectable="true">
            {visiblePeople.map((person) => {
              const isSelected = selectedPeople.some((selected) => selected.id === person.id)
              const otherAssignment = lineAssignments.find((assignment) => assignment.profile_id === person.id && assignment.route_id !== routeId)
              const otherRoute = routes.find((route) => route.id === otherAssignment?.route_id)
              const routeLabel = otherRoute ? `On ${otherRoute.name}` : ''
              return (
                <button
                  type="button"
                  key={person.id}
                  role="option"
                  aria-selected={isSelected}
                  className={`people-assignment-option ${isSelected ? 'selected' : ''}`}
                  onClick={() => onToggle(person.id, !isSelected)}
                >
                  <span className="people-assignment-checkbox">{isSelected && <Check size={13} strokeWidth={2.5} />}</span>
                  <span className="people-assignment-person">
                    <strong>{person.full_name ?? 'Unknown person'}</strong>
                    <small>{person.profile_code ?? person.role ?? 'Team member'}</small>
                  </span>
                  {routeLabel && <span className="people-assignment-current">{routeLabel}</span>}
                </button>
              )
            })}
            {!visiblePeople.length && <div className="people-assignment-empty">No matching people.</div>}
          </div>
          <p className="people-assignment-note">Selecting someone on another line moves them here.</p>
        </div>,
        document.body,
      )}
    </div>
  )
}

function errorMessage(error: unknown) {
  if (typeof error === 'object' && error && 'message' in error) return String((error as ApiError).message)
  return 'Request failed'
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string) {
  let timeout: number | undefined
  const timedOut = new Promise<T>((_, reject) => {
    timeout = window.setTimeout(() => reject(new Error(message)), timeoutMs)
  })
  return Promise.race([promise, timedOut]).finally(() => {
    if (timeout !== undefined) window.clearTimeout(timeout)
  })
}

function isE164Phone(phone: string) {
  return /^\+[1-9]\d{7,14}$/.test(phone)
}

function indiaNationalNumber(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (phone.startsWith('+91')) return digits.slice(2, 12)
  if (digits.startsWith('91') && digits.length > 10) return digits.slice(2, 12)
  return digits.slice(0, 10)
}

function PhoneNumberInput({
  value,
  defaultValue = '',
  name,
  required = false,
  placeholder = '9876543210',
  autoComplete = 'tel',
  onChange,
  onBlur,
}: {
  value?: string
  defaultValue?: string
  name?: string
  required?: boolean
  placeholder?: string
  autoComplete?: string
  onChange?: (phone: string) => void
  onBlur?: (phone: string) => void
}) {
  const [localDigits, setLocalDigits] = useState(indiaNationalNumber(defaultValue))
  const digits = value === undefined ? localDigits : indiaNationalNumber(value)

  const updateDigits = (input: string) => {
    const nextDigits = indiaNationalNumber(input)
    if (value === undefined) setLocalDigits(nextDigits)
    onChange?.(nextDigits ? `+91${nextDigits}` : '')
  }

  return (
    <div className="phone-number-input">
      <span aria-hidden="true">+91</span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete={autoComplete}
        name={name}
        required={required}
        placeholder={placeholder}
        value={digits}
        onChange={(event) => updateDigits(event.target.value)}
        onBlur={() => onBlur?.(digits ? `+91${digits}` : '')}
      />
    </div>
  )
}

function Login({ onRecoveryModeChange, recoveryMode }: { onRecoveryModeChange: (enabled: boolean) => void; recoveryMode: boolean }) {
  const [identifier, setIdentifier] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem(rememberMeStorageKey) !== 'false')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [flow, setFlow] = useState<'login' | 'request-email' | 'new-password'>('login')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const activeFlow = recoveryMode ? 'new-password' : flow

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (activeFlow === 'request-email') {
      void requestEmailReset()
      return
    }
    if (!supabase) {
      setError('Supabase frontend environment variables are not configured.')
      return
    }

    setBusy(true)

    try {
      if (activeFlow === 'login') {
        localStorage.setItem(rememberMeStorageKey, rememberMe ? 'true' : 'false')
        const loginId = identifier.trim()
        const response = await crmApi.profileLogin({ profile_code: loginId, password })
        const session = response.data?.data?.session
        if (!session?.access_token || !session?.refresh_token) throw new Error('Profile login did not return a session.')
        const { error: setSessionError } = await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        })
        if (setSessionError) throw setSessionError
      } else if (activeFlow === 'new-password') {
        if (newPassword.length < 8) throw new Error('Use a password with at least 8 characters.')
        if (newPassword !== confirmPassword) throw new Error('The passwords do not match.')

        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
        if (updateError) throw updateError

        const { error: signOutError } = await supabase.auth.signOut()
        if (signOutError) throw signOutError
        onRecoveryModeChange(false)
        setFlow('login')
        setPassword('')
        setNewPassword('')
        setConfirmPassword('')
        window.history.replaceState(null, document.title, `${window.location.pathname}${window.location.search}`)
        setSuccess('Password changed. Sign in with your ID and new password.')
      }
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const requestEmailReset = async () => {
    setError('')
    setSuccess('')
    if (!supabase) return setError('Supabase frontend environment variables are not configured.')
    const emailValue = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) return setError('Enter a valid email address.')

    setBusy(true)
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(emailValue, {
        redirectTo: window.location.origin,
      })
      if (resetError) throw resetError
      setSuccess('If an account uses this email, a password reset link has been sent.')
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const cancelRecovery = async () => {
    if (recoveryMode && supabase) {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) {
        setError(signOutError.message)
        return
      }
    }
    onRecoveryModeChange(false)
    setFlow('login')
    setEmail('')
    setNewPassword('')
    setConfirmPassword('')
    setError('')
    setSuccess('')
  }

  return (
    <main className="login-page">
      <div className="login-shell">
        <section className="login-welcome">
          <div className="welcome-orbit" aria-hidden="true" />
          <div className="welcome-glow" aria-hidden="true" />
          <div className="welcome-content">
            <div className="welcome-brand">
              <span className="welcome-logo-frame"><img src="/veera-viruksha-logo.png" alt="" /></span>
              <span>VEERA VIRUKSHA <i>SALES &amp; DISTRIBUTION</i></span>
            </div>
            <div className="welcome-message">
              <span className="welcome-eyebrow">YOUR BUSINESS, IN SYNC</span>
              <h2>Welcome back.<br /><strong>Let’s move forward.</strong></h2>
              <p>One secure workspace for your sales, routes, stock, and team operations.</p>
            </div>
            <div className="welcome-footer"><span />Built for your everyday business</div>
          </div>
        </section>

        <section className="login-content">
          <form className="login-form" onSubmit={submit}>
            <header className="login-heading">
              <span className="login-eyebrow">{activeFlow === 'login' ? 'SECURE TEAM ACCESS' : 'ACCOUNT RECOVERY'}</span>
              <h1>{activeFlow === 'login' ? 'Sign in' : activeFlow === 'request-email' ? 'Reset password' : 'Choose a new password'}</h1>
              <p>{activeFlow === 'login' ? 'Enter your Profile ID and password to continue.' : activeFlow === 'request-email' ? 'We’ll email a reset link to your account email.' : 'Create a new password for your account.'}</p>
            </header>
            {activeFlow === 'login' && <>
              <label className="login-field">Profile ID<input autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="Enter your Profile ID" required /></label>
              <label className="login-field">Password
                <span className="login-password-field">
                  <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required />
                  <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'} title={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </span>
              </label>
              <label className="remember-me">
                <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
                <span>Remember me</span>
              </label>
            </>}
            {activeFlow === 'request-email' && <label className="login-field">Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your account email" required /></label>}
            {activeFlow === 'new-password' && <>
              <label className="login-field">New password<input type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters" required /></label>
              <label className="login-field">Confirm new password<input type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" required /></label>
            </>}
            {error && <div className="error">{error}</div>}
            {success && <div className="ok">{success}</div>}
            {activeFlow === 'request-email'
              ? <button className="login-submit" disabled={busy}>{busy ? 'Sending link…' : 'Email reset link'}</button>
              : <button className="login-submit" disabled={busy}>{busy ? 'Please wait…' : activeFlow === 'login' ? 'Sign in securely' : 'Change password'}</button>}
            <div className="login-form-footer">
              {activeFlow === 'login'
                ? <button className="login-link" type="button" onClick={() => { setFlow('request-email'); setError(''); setSuccess('') }}>Forgot password?</button>
                : <button className="login-link" type="button" disabled={busy} onClick={() => void cancelRecovery()}>Back to sign in</button>}
              <p>Need access? Contact your Head Office administrator.</p>
            </div>
          </form>
          <div className="login-content-bottom">Protected access for Veera Viruksha teams</div>
        </section>
      </div>
    </main>
  )
}

function IssueStock({ refreshVersion }: { refreshVersion: number }) {
  const [todayDate] = useState(() => {
    const today = new Date()
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  })
  const [people, setPeople] = useState<Array<{ id: string; full_name: string; profile_code?: string | null; role: string }>>([])
  const [products, setProducts] = useState<Array<{ id: string; name: string; pcs_per_box?: number; active?: boolean }>>([])
  const [profileId, setProfileId] = useState('')
  const [quantities, setQuantities] = useState<Record<string, { boxes: number; pieces: number }>>({})
  const [personStock, setPersonStock] = useState<Record<string, { boxes: number; pieces: number }>>({})
  const [lastIssueDates, setLastIssueDates] = useState<Record<string, string>>({})
  const [editingStockProductId, setEditingStockProductId] = useState<string | null>(null)
  const [stockEditDraft, setStockEditDraft] = useState({ boxes: 0, pieces: 0 })
  const [stockEditBusy, setStockEditBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadOptions = useCallback(async (showLoading = true) => {
    if (!supabase) {
      setLoading(false)
      return
    }
    if (showLoading) setLoading(true)
    else setRefreshing(true)
    setError('')
    try {
      const [peopleResult, productResult] = await Promise.all([
        supabase.from('profiles').select('id,full_name,profile_code,active,role').eq('active', true).order('full_name'),
        supabase.from('products').select('id,name,pcs_per_box,active').order('name'),
      ])
      if (peopleResult.error) throw peopleResult.error
      if (productResult.error) throw productResult.error
      setPeople((peopleResult.data ?? []).filter((person) => person.role.startsWith('sales_')))
      setProducts(productResult.data ?? [])
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  const refreshPersonStock = useCallback(async (selectedProfileId: string, isCancelled: () => boolean = () => false) => {
    if (!supabase) return
    try {
      const [stockResult, ledgerResult] = await Promise.all([
        supabase
          .from('profile_stock')
          .select('product_id,box_quantity,piece_quantity')
          .eq('profile_id', selectedProfileId),
        supabase
          .from('stock_ledger')
          .select('product_id,created_at')
          .eq('profile_id', selectedProfileId)
          .eq('transaction_type', 'issue')
          .order('created_at', { ascending: false }),
      ])
      if (stockResult.error) throw stockResult.error
      if (ledgerResult.error) throw ledgerResult.error
      if (isCancelled()) return
      setPersonStock(Object.fromEntries((stockResult.data ?? []).map((row) => [row.product_id, {
        boxes: Number(row.box_quantity),
        pieces: Number(row.piece_quantity),
      }])))
      setLastIssueDates((ledgerResult.data ?? []).reduce<Record<string, string>>((dates, row) => {
        if (!dates[row.product_id]) dates[row.product_id] = row.created_at
        return dates
      }, {}))
      setError('')
    } catch (requestError) {
      if (!isCancelled()) setError(errorMessage(requestError))
    }
  }, [])

  useEffect(() => { void loadOptions(refreshVersion === 0) }, [loadOptions, refreshVersion])

  useEffect(() => {
    if (!supabase || !profileId) {
      setPersonStock({})
      setLastIssueDates({})
      return
    }
    let cancelled = false
    void refreshPersonStock(profileId, () => cancelled)
    const channel = supabase
      .channel(`issue-stock-${profileId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profile_stock', filter: `profile_id=eq.${profileId}` }, () => {
        void refreshPersonStock(profileId, () => cancelled)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_ledger', filter: `profile_id=eq.${profileId}` }, () => {
        void refreshPersonStock(profileId, () => cancelled)
      })
      .subscribe()
    return () => {
      cancelled = true
      void supabase.removeChannel(channel)
    }
  }, [profileId, refreshPersonStock])

  const setQuantity = (productId: string, unit: 'boxes' | 'pieces', value: number) => {
    const quantity = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0
    setQuantities((current) => ({
      ...current,
      [productId]: {
        boxes: current[productId]?.boxes ?? 0,
        pieces: current[productId]?.pieces ?? 0,
        [unit]: quantity,
      },
    }))
  }

  const adjustProductStock = async (productId: string, boxes: number, pieces: number) => {
    if (!supabase || !profileId) return
    const product = products.find((item) => item.id === productId)
    setError('')
    setSuccess('')
    setStockEditBusy(true)
    try {
      const { error: rpcError } = await supabase.rpc('adjust_profile_stock', {
        p_profile_id: profileId,
        p_product_id: productId,
        p_boxes: boxes,
        p_pieces: pieces,
      })
      if (rpcError) throw rpcError
      setEditingStockProductId(null)
      setSuccess(`${product?.name ?? 'Product'} stock updated. The adjustment was recorded.`)
      await refreshPersonStock(profileId)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setStockEditBusy(false)
    }
  }

  const startStockEdit = (productId: string) => {
    const currentStock = personStock[productId] ?? { boxes: 0, pieces: 0 }
    setStockEditDraft({ ...currentStock })
    setEditingStockProductId(productId)
    setError('')
    setSuccess('')
  }

  const clearProductStock = (productId: string) => {
    const product = products.find((item) => item.id === productId)
    if (!window.confirm(`Clear all ${product?.name ?? 'product'} stock for this person? The stock adjustment will remain in history.`)) return
    void adjustProductStock(productId, 0, 0)
  }

  const issue = async () => {
    if (!supabase) return
    setError('')
    setSuccess('')
    if (!profileId) return setError('Choose a person.')
    const items = Object.entries(quantities)
      .map(([product_id, amount]) => ({ product_id, boxes: amount.boxes, pieces: amount.pieces }))
      .filter((item) => item.boxes > 0 || item.pieces > 0)
    if (!items.length) return setError('Enter at least one quantity.')
    const inactiveItem = items.find((item) => !products.find((product) => product.id === item.product_id)?.active)
    if (inactiveItem) return setError('Inactive products cannot be issued.')
    setBusy(true)
    try {
      const { error: rpcError } = await supabase.rpc('issue_stock', { p_profile_id: profileId, p_items: items })
      if (rpcError) throw rpcError
      setQuantities({})
      setSuccess('Stock issued. The person’s on-hand quantities are updated.')
      await refreshPersonStock(profileId)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  const visibleProducts = products.filter((product) => product.active
    || (personStock[product.id]?.boxes ?? 0) > 0
    || (personStock[product.id]?.pieces ?? 0) > 0)

  return (
    <div className="stack issue-stock-page">
      <h2 className="mobile-page-title">Issue stock ({todayDate})</h2>
      {error && <div className="error" role="alert">{error}</div>}
      {success && <div className="ok" role="status">{success}</div>}

      <section className="issue-stock-person-card">
        <div className="issue-stock-person-intro">
          <div>
            <h3>Select a person</h3>
            <p>Active profiles with a sales role appear here.</p>
          </div>
          <button type="button" className="issue-stock-refresh" onClick={() => {
            void loadOptions(false)
            if (profileId) void refreshPersonStock(profileId)
          }} disabled={loading || refreshing} aria-label="Refresh people and stock">
            <RefreshCw size={16} className={refreshing ? 'is-spinning' : ''} />
            <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
          </button>
        </div>
        {loading ? (
          <div className="issue-stock-message">Loading people and products…</div>
        ) : people.length ? (
          <Dropdown
            className="wide-dropdown issue-stock-person-picker"
            value={profileId}
            placeholder="Choose a person…"
            ariaLabel="Choose a sales person"
            options={people.map((person) => ({ value: person.id, label: person.full_name || 'Unnamed person' }))}
            onChange={(value) => { setProfileId(value); setQuantities({}); setEditingStockProductId(null); setError(''); setSuccess('') }}
          />
        ) : (
          <div className="issue-stock-message">
            No active sales people are available. Add or activate a profile with a sales role first.
          </div>
        )}
      </section>

      <section className="issue-stock-inventory-card">
        <div className="issue-stock-section-heading">
          <div>
            <div><h3>Issue quantities</h3><p>Enter boxes and extra pieces for the selected person.</p></div>
          </div>
        </div>
        {!profileId ? (
          <div className="issue-stock-message issue-stock-message--center">Select a person to view their current stock.</div>
        ) : !visibleProducts.length ? (
          <div className="issue-stock-message issue-stock-message--center">No active products are available to issue.</div>
        ) : (
          <>
            <div className="table-wrap issue-stock-table-wrap">
              <table className="demo-table issue-stock-table mobile-cards-table">
                <thead><tr><th>Product</th><th>Already has</th><th>Last issue date</th><th>Issue now</th><th>Actions</th></tr></thead>
                <tbody>
                  {visibleProducts.map((product) => {
                    const perBox = Number(product.pcs_per_box || 1)
                    const boxes = quantities[product.id]?.boxes ?? 0
                    const pieces = quantities[product.id]?.pieces ?? 0
                    const heldBoxes = personStock[product.id]?.boxes ?? 0
                    const heldPieces = personStock[product.id]?.pieces ?? 0
                    const editingStock = editingStockProductId === product.id
                    const lastIssueDate = lastIssueDates[product.id]
                    const hasNoStock = heldBoxes === 0 && heldPieces === 0
                    return (
                      <tr key={product.id}>
                        <td data-label="Product">
                          <div className="issue-stock-product-line">
                            <strong className={`issue-product-name ${hasNoStock ? 'issue-stock-product--empty-stock' : ''}`}>{product.name}</strong>
                            <span className="issue-pcs-per-box">{perBox}/box</span>
                          </div>
                        </td>
                        <td data-label="Already has">
                          {editingStock ? (
                            <div className="qty-input demo-qty issue-stock-quantity-inputs issue-stock-edit-inputs">
                              <label><input type="number" min="0" step="1" value={String(stockEditDraft.boxes)} onChange={(event) => setStockEditDraft((current) => ({ ...current, boxes: Math.max(0, Math.trunc(Number(event.target.value || 0))) }))} aria-label={`${product.name} boxes on hand`} /><span>box</span></label>
                              <label><input type="number" min="0" step="1" value={String(stockEditDraft.pieces)} onChange={(event) => setStockEditDraft((current) => ({ ...current, pieces: Math.max(0, Math.trunc(Number(event.target.value || 0))) }))} aria-label={`${product.name} pieces on hand`} /><span>pc</span></label>
                            </div>
                          ) : (
                            <div className="issue-stock-held">
                              <strong>{heldBoxes.toLocaleString('en-IN')}</strong><span>box</span>
                              <strong>{heldPieces.toLocaleString('en-IN')}</strong><span>pc</span>
                            </div>
                          )}
                        </td>
                        <td data-label="Last issue date">
                          <span className="issue-stock-last-date">
                            {lastIssueDate ? formatIssueDate(lastIssueDate) : '—'}
                          </span>
                        </td>
                        <td data-label="Issue now">
                          <div className="qty-input demo-qty issue-stock-quantity-inputs">
                            {product.active ? <>
                              <label><input type="number" min="0" step="1" value={String(boxes)} disabled={busy || stockEditBusy || editingStockProductId !== null} onChange={(event) => setQuantity(product.id, 'boxes', Number(event.target.value || 0))} aria-label={`${product.name} boxes to issue`} /><span>box</span></label>
                              <label><input type="number" min="0" step="1" value={String(pieces)} disabled={busy || stockEditBusy || editingStockProductId !== null} onChange={(event) => setQuantity(product.id, 'pieces', Number(event.target.value || 0))} aria-label={`${product.name} pieces to issue`} /><span>pc</span></label>
                            </> : <span className="issue-stock-inactive">Inactive product</span>}
                          </div>
                        </td>
                        <td data-label="Actions">
                          <div className="issue-stock-row-actions">
                            {editingStock ? <>
                              <button type="button" className="issue-stock-action-save" title="Save stock" aria-label={`Save ${product.name} stock`} disabled={stockEditBusy || busy} onClick={() => void adjustProductStock(product.id, stockEditDraft.boxes, stockEditDraft.pieces)}><Check size={15} /></button>
                              <button type="button" className="issue-stock-action-cancel" title="Cancel editing" aria-label={`Cancel editing ${product.name} stock`} disabled={stockEditBusy} onClick={() => setEditingStockProductId(null)}><X size={15} /></button>
                            </> : <>
                              <button type="button" className="issue-stock-action-edit" title="Edit stock" aria-label={`Edit ${product.name} stock`} disabled={stockEditBusy || busy || editingStockProductId !== null} onClick={() => startStockEdit(product.id)}><Pencil size={14} /></button>
                              <button type="button" className="issue-stock-action-delete" title="Clear stock" aria-label={`Clear ${product.name} stock`} disabled={stockEditBusy || busy || editingStockProductId !== null || (heldBoxes === 0 && heldPieces === 0)} onClick={() => clearProductStock(product.id)}><Trash2 size={14} /></button>
                            </>}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="issue-stock-submit-row">
              <span>Saved issues and stock adjustments update on-hand quantities immediately.</span>
              <button
                type="button"
                className="primary issue-stock-header-submit"
                disabled={busy || stockEditBusy || editingStockProductId !== null || !profileId}
                onClick={() => void issue()}
              >
                <PackageCheck size={16} />
                {busy ? 'Issuing…' : 'Issue stock'}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

function formatCurrency(value: unknown) {
  return `₹${Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

function formatIssueDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const parts = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('day')}/${part('month')}/${part('year')} ${part('hour')}:${part('minute')}`
}

function ProductsPage({ client, refreshVersion }: { client: any; refreshVersion: number }) {
  const [products, setProducts] = useState<any[]>([])
  const [schemes, setSchemes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [showAddProduct, setShowAddProduct] = useState(false)
  const [archivingProductId, setArchivingProductId] = useState<string | null>(null)
  const [draft, setDraft] = useState({ name: '', sku: '', unit_price: '', pcs_per_box: '1' })

  const load = async (showLoading = true) => {
    if (showLoading) setLoading(true)
    setError('')
    const [productResult, schemeResult] = await Promise.all([
      client.from('products').select('*').order('sort_order').order('name'),
      client.from('schemes').select('*').eq('active', true),
    ])
    if (productResult.error) setError(productResult.error.message)
    else setProducts(productResult.data ?? [])
    if (!schemeResult.error) setSchemes(schemeResult.data ?? [])
    setLoading(false)
  }

  useEffect(() => { void load(refreshVersion === 0) }, [client, refreshVersion])

  const saveProduct = async (id: string, patch: Record<string, unknown>) => {
    setError('')
    const name = String(patch.name ?? '').trim()
    const price = Number(patch.unit_price)
    const piecesPerBox = Number(patch.pcs_per_box)
    if (!name) {
      setError('Product name is required.')
      return false
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Enter a rate greater than zero.')
      return false
    }
    if (!Number.isInteger(piecesPerBox) || piecesPerBox < 1) {
      setError('Pieces per box must be a whole number greater than zero.')
      return false
    }
    patch = { ...patch, name, unit_price: price, price, pcs_per_box: piecesPerBox }
    try {
      const { error: updateError } = await client.from('products').update(patch).eq('id', id)
      if (updateError) throw updateError
      setProducts((current) => current.map((product) => product.id === id ? { ...product, ...patch } : product))
      return true
    } catch (requestError) {
      setError(errorMessage(requestError))
      return false
    }
  }

  const archiveProduct = async (product: any) => {
    if (!window.confirm(`Remove "${product.name}" from the active product list? Existing stock and transaction history will be kept.`)) return
    setError('')
    setArchivingProductId(product.id)
    try {
      const { error: updateError } = await client.from('products').update({ active: false }).eq('id', product.id)
      if (updateError) throw updateError
      setProducts((current) => current.map((item) => item.id === product.id ? { ...item, active: false } : item))
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setArchivingProductId(null)
    }
  }

  const saveScheme = async (productId: string, buyQty: string, freeQty: string) => {
    setError('')
    const hasBuy = buyQty.trim() !== ''
    const hasFree = freeQty.trim() !== ''
    if (hasBuy !== hasFree) {
      setError('Enter both scheme quantities, or leave both blank to remove the scheme.')
      return false
    }
    const buy = Number(buyQty)
    const free = Number(freeQty)
    if (hasBuy && (!Number.isInteger(buy) || !Number.isInteger(free) || buy < 1 || free < 1)) {
      setError('Scheme quantities must be positive whole numbers.')
      return false
    }
    try {
      const { error: deactivateError } = await client
        .from('schemes')
        .update({ active: false })
        .eq('product_id', productId)
        .eq('active', true)
      if (deactivateError) throw deactivateError
      if (hasBuy && hasFree) {
        const { error: insertError } = await client.from('schemes').insert({
          product_id: productId,
          buy_qty: buy,
          free_qty: free,
          active: true,
        })
        if (insertError) throw insertError
      }
      await load(false)
      return true
    } catch (requestError) {
      setError(errorMessage(requestError))
      await load(false)
      return false
    }
  }

  const addProduct = async () => {
    setError('')
    if (!draft.name.trim() || !draft.unit_price) return setError('Name and rate are required')
    const { error: insertError } = await client.from('products').insert({
      name: draft.name.trim(),
      sku: draft.sku.trim() || null,
      unit_price: Number(draft.unit_price),
      price: Number(draft.unit_price),
      pcs_per_box: Number(draft.pcs_per_box) || 1,
      sort_order: products.length,
      unit: 'piece',
      active: true,
    })
    if (insertError) return setError(insertError.message)
    setDraft({ name: '', sku: '', unit_price: '', pcs_per_box: '1' })
    setShowAddProduct(false)
    await load()
  }

  if (loading && products.length === 0) return <PageLoadingSkeleton />
  const schemeByProduct = Object.fromEntries(schemes.map((scheme) => [scheme.product_id, scheme]))
  const displayedProducts = products.filter((product) => showInactive || product.active)
  const inactiveProductCount = products.filter((product) => !product.active).length

  return (
    <div className="stack page-content-enter">
      {error && <div className="error">{error}</div>}
      <section className="demo-card">
        <div className="demo-card-head">
          <h2>Products, rates &amp; schemes</h2>
          <div className="demo-card-head-actions">
            {inactiveProductCount > 0 && <button type="button" className="record-edit-button" onClick={() => setShowInactive((current) => !current)}>{showInactive ? 'Hide inactive' : `Show inactive (${inactiveProductCount})`}</button>}
            <button className="primary" onClick={() => { setError(''); setShowAddProduct(true) }}>+&nbsp; Add product</button>
          </div>
        </div>
        <p className="muted small">Same rate for every shop. Scheme: every full “buy” pieces gets “free” pieces; blank = no scheme.</p>
        <div className="table-wrap">
          <table className="demo-table products-table mobile-cards-table">
            <thead><tr><th>Product</th><th>Rate/pc</th><th>Pcs/box</th><th>Scheme buy</th><th>Free</th><th>Active</th><th>Actions</th></tr></thead>
            <tbody>
              {displayedProducts.map((product) => (
                <SchemeProductRow
                  key={product.id}
                  product={product}
                  scheme={schemeByProduct[product.id]}
                  onSave={saveProduct}
                  onScheme={saveScheme}
                  onArchive={archiveProduct}
                  archiving={archivingProductId === product.id}
                  onValidationError={setError}
                />
              ))}
              {!displayedProducts.length && <tr><td colSpan={7} className="empty-state">{showInactive ? 'No products to show.' : 'No active products. Add a product or show inactive products.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {showAddProduct && createPortal(
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAddProduct(false) }}>
          <form className="modal branded-modal branded-modal--product" onSubmit={(event) => { event.preventDefault(); void addProduct() }} onMouseDown={(event) => event.stopPropagation()}>
            <header className="branded-modal-header">
              <div className="branded-modal-icon"><Boxes size={21} strokeWidth={1.8} /></div>
              <div className="branded-modal-title">
                <span className="branded-modal-eyebrow">VEERA VIRUKSHA · CATALOG</span>
                <h2>Add product</h2>
                <p>Set up the product details and standard selling rate.</p>
              </div>
              <button className="branded-modal-close" type="button" onClick={() => setShowAddProduct(false)} aria-label="Close dialog"><X size={18} /></button>
            </header>
            <div className="branded-modal-body">
              {error && <div className="branded-modal-error" role="alert">{error}</div>}
              <section className="branded-modal-section">
                <div className="branded-section-heading">
                  <span>01</span>
                  <div><h3>Product details</h3><p>Use a clear name and packaging information.</p></div>
                </div>
                <div className="branded-modal-grid">
                  <label className="full-span">Product name<input placeholder="e.g. Washing soap 250g" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
                  <label>SKU <span className="field-optional">Optional</span><input value={draft.sku} onChange={(event) => setDraft({ ...draft, sku: event.target.value })} placeholder="Product code" /></label>
                  <label>Pieces per box<input inputMode="numeric" value={draft.pcs_per_box} onChange={(event) => setDraft({ ...draft, pcs_per_box: event.target.value })} required /></label>
                  <label className="full-span">Rate per piece<input inputMode="decimal" value={draft.unit_price} onChange={(event) => setDraft({ ...draft, unit_price: event.target.value })} placeholder="₹ 0.00" required /></label>
                </div>
              </section>
            </div>
            <footer className="branded-modal-footer">
              <div className="branded-security-note"><ShieldCheck size={17} /><span>Product rates and schemes can be updated later.</span></div>
              <div className="branded-modal-actions">
                <button type="button" onClick={() => setShowAddProduct(false)}>Cancel</button>
                <button type="submit" className="primary"><Boxes size={16} />Add product</button>
              </div>
            </footer>
          </form>
        </div>,
        document.body,
      )}
    </div>
  )
}

function SchemeProductRow({ product, scheme, onSave, onScheme, onArchive, archiving, onValidationError }: {
  product: any
  scheme?: any
  onSave: (id: string, patch: Record<string, unknown>) => Promise<boolean>
  onScheme: (id: string, buy: string, free: string) => Promise<boolean>
  onArchive: (product: any) => void
  archiving: boolean
  onValidationError: (message: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<ProductDraft>({
    name: product.name ?? '',
    unit_price: String(product.unit_price ?? product.price ?? 0),
    pcs_per_box: String(product.pcs_per_box ?? 1),
    buy_qty: scheme ? String(scheme.buy_qty) : '',
    free_qty: scheme ? String(scheme.free_qty) : '',
    active: Boolean(product.active),
  })

  const beginEdit = () => {
    setDraft({
      name: product.name ?? '',
      unit_price: String(product.unit_price ?? product.price ?? 0),
      pcs_per_box: String(product.pcs_per_box ?? 1),
      buy_qty: scheme ? String(scheme.buy_qty) : '',
      free_qty: scheme ? String(scheme.free_qty) : '',
      active: Boolean(product.active),
    })
    setEditing(true)
  }

  const save = async () => {
    const name = draft.name.trim()
    const price = Number(draft.unit_price)
    const piecesPerBox = Number(draft.pcs_per_box)
    const hasBuy = draft.buy_qty.trim() !== ''
    const hasFree = draft.free_qty.trim() !== ''
    const buy = Number(draft.buy_qty)
    const free = Number(draft.free_qty)
    if (!name) return onValidationError('Product name is required.')
    if (!Number.isFinite(price) || price <= 0) return onValidationError('Enter a rate greater than zero.')
    if (!Number.isInteger(piecesPerBox) || piecesPerBox < 1) return onValidationError('Pieces per box must be a whole number greater than zero.')
    if (hasBuy !== hasFree) return onValidationError('Enter both scheme quantities, or leave both blank to remove the scheme.')
    if (hasBuy && (!Number.isInteger(buy) || !Number.isInteger(free) || buy < 1 || free < 1)) {
      return onValidationError('Scheme quantities must be positive whole numbers.')
    }
    onValidationError('')
    setSaving(true)
    const productSaved = await onSave(product.id, {
      name,
      unit_price: price,
      price,
      pcs_per_box: piecesPerBox,
      active: draft.active,
    })
    if (productSaved) {
      const schemeChanged =
        draft.buy_qty !== (scheme ? String(scheme.buy_qty) : '') ||
        draft.free_qty !== (scheme ? String(scheme.free_qty) : '')
      const schemeSaved = !schemeChanged || await onScheme(product.id, draft.buy_qty, draft.free_qty)
      if (schemeSaved) setEditing(false)
    }
    setSaving(false)
  }

  return (
    <tr className={`${product.active ? '' : 'dim'} ${editing ? 'record-editing' : ''}`}>
      <td data-label="Product">{editing
        ? <input className="record-edit-input" aria-label="Product name" autoFocus value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} />
        : product.name}</td>
      <td data-label="Rate per piece">{editing
        ? <input className="record-edit-input numeric-edit-input" aria-label="Rate per piece" inputMode="decimal" value={draft.unit_price} onChange={(event) => setDraft((current) => ({ ...current, unit_price: event.target.value }))} />
        : formatCurrency(product.unit_price ?? product.price)}</td>
      <td data-label="Pieces per box">{editing
        ? <input className="record-edit-input numeric-edit-input" aria-label="Pieces per box" inputMode="numeric" value={draft.pcs_per_box} onChange={(event) => setDraft((current) => ({ ...current, pcs_per_box: event.target.value }))} />
        : product.pcs_per_box ?? 1}</td>
      <td data-label="Scheme buy">{editing
        ? <input className="record-edit-input numeric-edit-input" aria-label="Scheme buy quantity" inputMode="numeric" value={draft.buy_qty} onChange={(event) => setDraft((current) => ({ ...current, buy_qty: event.target.value }))} />
        : scheme?.buy_qty ?? '—'}</td>
      <td data-label="Free">{editing
        ? <input className="record-edit-input numeric-edit-input" aria-label="Scheme free quantity" inputMode="numeric" value={draft.free_qty} onChange={(event) => setDraft((current) => ({ ...current, free_qty: event.target.value }))} />
        : scheme?.free_qty ?? '—'}</td>
      <td data-label="Active">{editing
        ? <ActiveSwitch checked={draft.active} onChange={(active) => setDraft((current) => ({ ...current, active }))} label={product.name} />
        : <span className={`record-status ${product.active ? 'is-active' : 'is-inactive'}`}>{product.active ? 'Active' : 'Inactive'}</span>}</td>
      <td data-label="Actions">
        <div className="record-row-actions">
          {editing ? (
            <>
              <button type="button" className="record-save-button" disabled={saving} onClick={() => void save()}><Check size={14} />{saving ? 'Saving…' : 'Save'}</button>
              <button type="button" className="record-cancel-button" disabled={saving} onClick={() => setEditing(false)}>Cancel</button>
            </>
          ) : (
            <button type="button" className="record-edit-button" onClick={beginEdit}><Pencil size={14} />Edit</button>
          )}
          {!editing && product.active && <button
            type="button"
            className="record-delete-button"
            title="Remove from active product list"
            aria-label={`Remove ${product.name} from active product list`}
            disabled={saving || archiving}
            onClick={() => void onArchive(product)}
          ><Trash2 size={15} /></button>}
        </div>
      </td>
    </tr>
  )
}

function ShopsPage({ client, refreshVersion }: { client: any; refreshVersion: number }) {
  const [shops, setShops] = useState<any[]>([])
  const [routes, setRoutes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [line, setLine] = useState('')
  const [day, setDay] = useState(0)
  const [search, setSearch] = useState('')
  const [showAddShop, setShowAddShop] = useState(false)
  const [editingShopId, setEditingShopId] = useState<string | null>(null)
  const [shopDraft, setShopDraft] = useState<ShopDraft | null>(null)
  const [savingShopId, setSavingShopId] = useState<string | null>(null)
  const [draft, setDraft] = useState({ name: '', owner_name: '', whatsapp: '', address: '', route_id: '', route_day: '1' })
  const week = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  const load = async (showLoading = true) => {
    if (showLoading) setLoading(true)
    const [shopResult, routeResult] = await Promise.all([
      client.from('shops').select('*').order('name'),
      client.from('routes').select('*').order('name'),
    ])
    if (shopResult.error) setError(shopResult.error.message)
    else setShops(shopResult.data ?? [])
    if (!routeResult.error) setRoutes(routeResult.data ?? [])
    setLoading(false)
  }

  useEffect(() => { void load(refreshVersion === 0) }, [client, refreshVersion])

  const updateShop = async (id: string, patch: Record<string, unknown>) => {
    setError('')
    try {
      const { error: updateError } = await client.from('shops').update(patch).eq('id', id)
      if (updateError) throw updateError
      setShops((current) => current.map((shop) => shop.id === id ? { ...shop, ...patch } : shop))
      return true
    } catch (requestError) {
      setError(errorMessage(requestError))
      return false
    }
  }

  const beginEditShop = (shop: any) => {
    setError('')
    setEditingShopId(shop.id)
    setShopDraft({
      name: shop.name ?? '',
      phone: shop.phone ?? '',
      route_id: shop.route_id ?? '',
      route_day: String(shop.route_day ?? 1),
      route_order: String(shop.route_order ?? 0),
      credit_limit: shop.credit_limit == null ? '' : String(shop.credit_limit),
      status: shop.status ?? 'approved',
    })
  }

  const saveShop = async (shop: any) => {
    if (!shopDraft) return
    const name = shopDraft.name.trim()
    const routeDay = Number(shopDraft.route_day)
    const routeOrder = Number(shopDraft.route_order)
    const creditLimit = shopDraft.credit_limit.trim() === '' ? null : Number(shopDraft.credit_limit)
    if (!name) return setError('Shop name is required.')
    if (!Number.isInteger(routeDay) || routeDay < 1 || routeDay > 7) return setError('Choose a valid route day.')
    if (!Number.isFinite(routeOrder) || routeOrder < 0) return setError('Route order must be zero or greater.')
    if (creditLimit !== null && (!Number.isFinite(creditLimit) || creditLimit < 0)) return setError('Credit limit must be zero or greater.')
    const patch: Record<string, unknown> = {
      name,
      route_id: shopDraft.route_id || null,
      route_day: routeDay,
      route_order: routeOrder,
      credit_limit: creditLimit,
      status: shopDraft.status,
    }
    const phoneDigits = shopDraft.phone.replace(/\D/g, '')
    const originalPhoneDigits = String(shop.phone ?? '').replace(/\D/g, '')
    if (phoneDigits !== originalPhoneDigits) {
      if (phoneDigits.length < 10) return setError('Enter a valid WhatsApp number with at least 10 digits.')
      patch.phone = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits
    }
    setSavingShopId(shop.id)
    if (await updateShop(shop.id, patch)) {
      setEditingShopId(null)
      setShopDraft(null)
    }
    setSavingShopId(null)
  }

  const addShop = async () => {
    setError('')
    const whatsapp = draft.whatsapp.replace(/\D/g, '')
    if (!draft.name || !draft.route_id || whatsapp.length < 10) return setError('Name, line and a 10-digit WhatsApp number are required')
    const { error: insertError } = await client.from('shops').insert({
      name: draft.name,
      route_id: draft.route_id,
      route_day: Number(draft.route_day),
      phone: whatsapp.length === 10 ? `91${whatsapp}` : whatsapp,
      address: draft.address,
      status: 'approved',
      credit_limit: 0,
    })
    if (insertError) return setError(insertError.message)
    setDraft({ name: '', owner_name: '', whatsapp: '', address: '', route_id: '', route_day: '1' })
    setShowAddShop(false)
    await load()
  }

  if (loading && shops.length === 0) return <PageLoadingSkeleton />
  const filtered = shops.filter((shop) =>
    (!line || shop.route_id === line) &&
    (!day || Number(shop.route_day) === day) &&
    shop.name?.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="stack page-content-enter">
      {error && <div className="error">{error}</div>}
      <section className="demo-card">
        <div className="demo-card-head">
          <h2>Shops &amp; weekly routes</h2>
          <button className="primary" onClick={() => { setError(''); setShowAddShop(true) }}>+&nbsp; Add shop</button>
        </div>
        <div className="row filters">
          <Dropdown value={line} placeholder="All lines" emptyOption="All lines" options={routes.map((route) => ({ value: route.id, label: route.name }))} onChange={setLine} ariaLabel="Filter line" />
          <Dropdown value={day} placeholder="All days" emptyOption="All days" options={[1,2,3,4,5,6,7].map((value) => ({ value, label: week[value] }))} onChange={(value) => setDay(Number(value))} ariaLabel="Filter day" />
          <input placeholder="Search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="demo-table shops-table mobile-cards-table">
            <thead><tr><th>Shop</th><th>Line</th><th>Day</th><th>Order</th><th>Credit limit</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map((shop) => {
                const isEditing = editingShopId === shop.id
                const routeName = routes.find((route) => route.id === shop.route_id)?.name ?? '—'
                return (
                  <tr key={shop.id} className={isEditing ? 'record-editing' : ''}>
                    <td data-label="Shop">{isEditing && shopDraft ? (
                      <div className="shop-edit-fields">
                        <input className="record-edit-input" aria-label="Shop name" autoFocus value={shopDraft.name} onChange={(event) => setShopDraft((current) => current ? { ...current, name: event.target.value } : current)} />
                        <input className="record-edit-input" aria-label="WhatsApp number" inputMode="tel" value={shopDraft.phone} placeholder="WhatsApp number" onChange={(event) => setShopDraft((current) => current ? { ...current, phone: event.target.value } : current)} />
                      </div>
                    ) : <><strong>{shop.name}</strong><div className="muted small">{shop.phone ?? '—'}</div></>}</td>
                    <td data-label="Line">{isEditing && shopDraft
                      ? <Dropdown value={shopDraft.route_id} placeholder="No line" emptyOption="No line" options={routes.map((route) => ({ value: route.id, label: route.name }))} onChange={(value) => setShopDraft((current) => current ? { ...current, route_id: value } : current)} ariaLabel={`Line for ${shop.name}`} />
                      : routeName}</td>
                    <td data-label="Day">{isEditing && shopDraft
                      ? <Dropdown value={shopDraft.route_day} options={[1,2,3,4,5,6,7].map((value) => ({ value, label: week[value] }))} onChange={(value) => setShopDraft((current) => current ? { ...current, route_day: value } : current)} ariaLabel={`Route day for ${shop.name}`} />
                      : week[Number(shop.route_day)] || '—'}</td>
                    <td data-label="Order">{isEditing && shopDraft
                      ? <input className="record-edit-input numeric-edit-input" aria-label="Route order" inputMode="numeric" value={shopDraft.route_order} onChange={(event) => setShopDraft((current) => current ? { ...current, route_order: event.target.value } : current)} />
                      : shop.route_order ?? 0}</td>
                    <td data-label="Credit limit">{isEditing && shopDraft
                      ? <input className="record-edit-input numeric-edit-input" aria-label="Credit limit" inputMode="decimal" value={shopDraft.credit_limit} placeholder="No limit" onChange={(event) => setShopDraft((current) => current ? { ...current, credit_limit: event.target.value } : current)} />
                      : shop.credit_limit == null ? '—' : formatCurrency(shop.credit_limit)}</td>
                    <td data-label="Balance">—</td>
                    <td data-label="Status">{isEditing && shopDraft
                      ? <Dropdown value={shopDraft.status} options={['pending','approved','rejected','inactive'].map((status) => ({ value: status, label: status }))} onChange={(value) => setShopDraft((current) => current ? { ...current, status: value } : current)} ariaLabel={`Status for ${shop.name}`} />
                      : <span className="shop-status-text">{shop.status ?? 'approved'}</span>}</td>
                    <td data-label="Actions">
                      <div className="record-row-actions">
                        {isEditing ? (
                          <>
                            <button type="button" className="record-save-button" disabled={savingShopId === shop.id} onClick={() => void saveShop(shop)}><Check size={14} />{savingShopId === shop.id ? 'Saving…' : 'Save'}</button>
                            <button type="button" className="record-cancel-button" disabled={savingShopId === shop.id} onClick={() => { setEditingShopId(null); setShopDraft(null); setError('') }}>Cancel</button>
                          </>
                        ) : (
                          <button type="button" className="record-edit-button" disabled={Boolean(editingShopId)} onClick={() => beginEditShop(shop)}><Pencil size={14} />Edit</button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!filtered.length && (
                <tr>
                  <td colSpan={8} className="empty-state">
                    {shops.length
                      ? 'No shops match your search or filters. Adjust them and try again.'
                      : 'No shops yet. Add a shop to start organizing visits.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {showAddShop && createPortal(
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAddShop(false) }}>
          <form className="modal branded-modal branded-modal--shop" onSubmit={(event) => { event.preventDefault(); void addShop() }} onMouseDown={(event) => event.stopPropagation()}>
            <header className="branded-modal-header">
              <div className="branded-modal-icon"><Store size={21} strokeWidth={1.8} /></div>
              <div className="branded-modal-title">
                <span className="branded-modal-eyebrow">VEERA VIRUKSHA · CUSTOMERS</span>
                <h2>Add shop</h2>
                <p>Register a shop and assign it to a line and route day.</p>
              </div>
              <button className="branded-modal-close" type="button" onClick={() => setShowAddShop(false)} aria-label="Close dialog"><X size={18} /></button>
            </header>
            <div className="branded-modal-body">
              {error && <div className="branded-modal-error" role="alert">{error}</div>}
              <section className="branded-modal-section">
                <div className="branded-section-heading">
                  <span>01</span>
                  <div><h3>Shop information</h3><p>Enter the shop and primary contact details.</p></div>
                </div>
                <div className="branded-modal-grid">
                  <label className="full-span">Shop name<input placeholder="Enter shop name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
                  <label>Owner name <span className="field-optional">Optional</span><input value={draft.owner_name} onChange={(event) => setDraft({ ...draft, owner_name: event.target.value })} placeholder="Contact person" /></label>
                  <label>WhatsApp number<input inputMode="tel" value={draft.whatsapp} onChange={(event) => setDraft({ ...draft, whatsapp: event.target.value })} placeholder="10-digit number" required /></label>
                  <label className="full-span">Street / area<input value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} placeholder="Shop address" /></label>
                </div>
              </section>
              <section className="branded-modal-section">
                <div className="branded-section-heading">
                  <span>02</span>
                  <div><h3>Route assignment</h3><p>Choose the servicing line and regular visit day.</p></div>
                </div>
                <div className="branded-modal-grid">
                  <label>Line<Dropdown value={draft.route_id} placeholder="Select a line" emptyOption="No line" options={routes.map((route) => ({ value: route.id, label: route.name }))} onChange={(value) => setDraft({ ...draft, route_id: value })} ariaLabel="Shop line" preferBelow /></label>
                  <label>Route day<Dropdown value={draft.route_day} options={[1,2,3,4,5,6,7].map((value) => ({ value, label: week[value] }))} onChange={(value) => setDraft({ ...draft, route_day: value })} ariaLabel="Route day" preferBelow /></label>
                </div>
              </section>
            </div>
            <footer className="branded-modal-footer">
              <div className="branded-security-note"><ShieldCheck size={17} /><span>Shop route details can be changed at any time.</span></div>
              <div className="branded-modal-actions">
                <button type="button" onClick={() => setShowAddShop(false)}>Cancel</button>
                <button type="submit" className="primary"><Store size={16} />Add shop</button>
              </div>
            </footer>
          </form>
        </div>,
        document.body,
      )}
    </div>
  )
}

function SettingsPage({ client }: { client: any }) {
  const [settings, setSettings] = useState<any>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    client.from('settings').select('*').eq('id', 1).maybeSingle().then(({ data, error: loadError }: any) => {
      if (loadError) setError(loadError.message)
      else setSettings(data ?? { id: 1, default_credit_limit: 0, new_shop_credit_limit: 0, replacement_auto_qty: 0, ho_whatsapp: '', app_url: '' })
    })
  }, [client])

  const save = async () => {
    setError('')
    setSuccess('')
    const { error: saveError } = await client.from('settings').update({
      default_credit_limit: Number(settings.default_credit_limit || 0),
      new_shop_credit_limit: Number(settings.new_shop_credit_limit || 0),
      replacement_auto_qty: Number(settings.replacement_auto_qty || 0),
      ho_whatsapp: settings.ho_whatsapp?.replace(/\D/g, '') || null,
      app_url: settings.app_url || null,
    }).eq('id', 1)
    if (saveError) setError(saveError.message)
    else setSuccess('Saved.')
  }

  if (!settings) return error ? <div className="error" role="alert">{error}</div> : <PageLoadingSkeleton />
  return (
    <section className="demo-card settings-page">
      <h2>Settings</h2>
      {error && <div className="error">{error}</div>}
      {success && <div className="ok">{success}</div>}
      <label>Default credit limit per shop ₹<input inputMode="decimal" value={settings.default_credit_limit ?? ''} onChange={(event) => setSettings({ ...settings, default_credit_limit: event.target.value })} /></label>
      <p className="muted small">Shops with their own limit use that instead.</p>
      <label>Credit limit for new (unapproved) shops ₹<input inputMode="decimal" value={settings.new_shop_credit_limit ?? ''} onChange={(event) => setSettings({ ...settings, new_shop_credit_limit: event.target.value })} /></label>
      <label>Replacement pieces per visit without approval<input inputMode="numeric" value={settings.replacement_auto_qty ?? ''} onChange={(event) => setSettings({ ...settings, replacement_auto_qty: event.target.value })} /></label>
      <label>HO WhatsApp number for approval alerts<input inputMode="tel" placeholder="919876543210" value={settings.ho_whatsapp ?? ''} onChange={(event) => setSettings({ ...settings, ho_whatsapp: event.target.value })} /></label>
      <label>App address (used in WhatsApp links)<input placeholder="https://sales.veeraviruksha.com" value={settings.app_url ?? ''} onChange={(event) => setSettings({ ...settings, app_url: event.target.value })} /></label>
      <button className="primary" onClick={() => void save()}>Save</button>
    </section>
  )
}

function LinesPeoplePage({ client, onChanged, refreshVersion }: { client: any; onChanged: () => void; refreshVersion: number }) {
  const [routes, setRoutes] = useState<any[]>([])
  const [people, setPeople] = useState<any[]>([])
  const [lineAssignments, setLineAssignments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeLinesTab, setActiveLinesTab] = useState<'lines' | 'people'>('lines')
  const [newLineName, setNewLineName] = useState('')
  const [showAddLine, setShowAddLine] = useState(false)
  const [newLineBeat, setNewLineBeat] = useState('')
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null)
  const [routeDraft, setRouteDraft] = useState<{ name: string; beatNo: string } | null>(null)
  const [savingRouteId, setSavingRouteId] = useState<string | null>(null)
  const [showAddPerson, setShowAddPerson] = useState(false)
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null)
  const [personDraft, setPersonDraft] = useState<PersonDraft | null>(null)
  const [savingPersonId, setSavingPersonId] = useState<string | null>(null)
  const [personRole, setPersonRole] = useState<'sales_agent' | 'sales_manager' | 'head_office_admin'>('sales_agent')
  const [personRoute, setPersonRoute] = useState('')
  const [addingPerson, setAddingPerson] = useState(false)
  const [personError, setPersonError] = useState('')
  const [showInactivePeople, setShowInactivePeople] = useState(false)

  const load = async (showLoading = true) => {
    if (showLoading) setLoading(true)
    setError('')
    const [routeResult, peopleResult, assignmentResult] = await Promise.all([
      client.from('routes').select('*').order('name'),
      client.from('profiles').select('*').order('full_name'),
      client.from('line_assignments').select('profile_id,route_id'),
    ])
    if (routeResult.error) setError(routeResult.error.message)
    else setRoutes(routeResult.data ?? [])
    if (peopleResult.error) setError(peopleResult.error.message)
    else setPeople(peopleResult.data ?? [])
    if (assignmentResult.error) setError(assignmentResult.error.message)
    else setLineAssignments(assignmentResult.data ?? [])
    setLoading(false)
  }

  useEffect(() => { void load(refreshVersion === 0) }, [client, refreshVersion])

  const updatePerson = async (id: string, patch: Record<string, unknown>) => {
    const normalizedPatch = { ...patch }
    if ('profile_code' in patch) {
      const profileCode = String(patch.profile_code ?? '').trim().toUpperCase()
      if (!profileCode) {
        setError('Profile ID is required.')
        return false
      }
      normalizedPatch.profile_code = profileCode
    }
    const apiPatch: Record<string, string> = {}
    if ('phone' in normalizedPatch) {
      const phone = String(normalizedPatch.phone ?? '').trim()
      if (!isE164Phone(phone)) {
        setError('Enter the phone number in international format, for example +919876543210.')
        return false
      }
      apiPatch.phone = phone
    }
    if ('auth_email' in normalizedPatch) {
      const email = String(normalizedPatch.auth_email ?? '').trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Enter a valid email address.')
        return false
      }
      normalizedPatch.auth_email = email
      apiPatch.email = email
    }
    const profilePatch = { ...normalizedPatch }
    delete profilePatch.phone
    delete profilePatch.auth_email
    setError('')
    try {
      if (Object.keys(apiPatch).length) await crmApi.updateUser(id, apiPatch)
      if (Object.keys(profilePatch).length) {
        const { error: updateError } = await client.from('profiles').update(profilePatch).eq('id', id)
        if (updateError) throw updateError
      }
      setPeople((current) => current.map((person) => person.id === id ? { ...person, ...normalizedPatch } : person))
      return true
    } catch (requestError) {
      setError(errorMessage(requestError))
      return false
    }
  }

  const beginEditPerson = (person: any) => {
    setError('')
    setEditingPersonId(person.id)
    setPersonDraft({
      profile_code: person.profile_code ?? '',
      full_name: person.full_name ?? '',
      role: person.role ?? 'sales_agent',
      auth_email: person.auth_email ?? '',
      phone: person.phone ?? '',
      active: Boolean(person.active),
    })
  }

  const savePerson = async (person: any) => {
    if (!personDraft) return
    const patch: Record<string, unknown> = {}
    if (personDraft.profile_code.trim() !== (person.profile_code ?? '')) patch.profile_code = personDraft.profile_code
    if (personDraft.full_name.trim() !== (person.full_name ?? '')) patch.full_name = personDraft.full_name.trim()
    if (personDraft.role !== person.role) patch.role = personDraft.role
    if (personDraft.auth_email.trim().toLowerCase() !== (person.auth_email ?? '').toLowerCase()) patch.auth_email = personDraft.auth_email
    if (personDraft.phone !== (person.phone ?? '')) patch.phone = personDraft.phone
    if (personDraft.active !== Boolean(person.active)) patch.active = personDraft.active
    if ('full_name' in patch && !patch.full_name) {
      setError('Name is required.')
      return
    }
    if (!Object.keys(patch).length) {
      setEditingPersonId(null)
      setPersonDraft(null)
      return
    }
    setSavingPersonId(person.id)
    if (await updatePerson(person.id, patch)) {
      setEditingPersonId(null)
      setPersonDraft(null)
    }
    setSavingPersonId(null)
  }

  const archivePerson = async (person: any) => {
    if (!window.confirm(`Mark "${person.full_name}" inactive and remove them from the active People list? Their profile and history will be kept.`)) return
    setSavingPersonId(person.id)
    await updatePerson(person.id, { active: false })
    setSavingPersonId(null)
  }

  const saveRoute = async (route: any) => {
    const name = routeDraft?.name.trim() ?? ''
    if (!name) {
      setError('Line name is required.')
      return
    }
    setSavingRouteId(route.id)
    setError('')
    const beatNo = routeDraft?.beatNo.trim() ?? ''
    try {
      const { error: updateError } = await client
        .from('routes')
        .update({ name, beat_no: beatNo || null })
        .eq('id', route.id)
      if (updateError) throw updateError
      setRoutes((current) => current.map((item) => item.id === route.id ? { ...item, name, beat_no: beatNo || null } : item))
      setEditingRouteId(null)
      setRouteDraft(null)
    } catch (requestError) {
      setError(errorMessage(requestError))
    } finally {
      setSavingRouteId(null)
    }
  }

  const addLine = async () => {
    const name = newLineName.trim()
    if (!name) return
    setError('')
    const code = name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '')
    const beatNo = newLineBeat.trim() || null
    const { error: insertError } = await client.from('routes').insert({ code, name, beat_no: beatNo, active: true })
    if (insertError) setError(insertError.message)
    else {
      setNewLineName('')
      setNewLineBeat('')
      setShowAddLine(false)
      await load()
      onChanged()
    }
  }

  const assignPerson = async (profileId: string, routeId: string) => {
    const previous = lineAssignments
    setLineAssignments((current) => routeId
      ? current.some((assignment) => assignment.profile_id === profileId)
        ? current.map((assignment) => assignment.profile_id === profileId ? { ...assignment, route_id: routeId } : assignment)
        : [...current, { profile_id: profileId, route_id: routeId }]
      : current.filter((assignment) => assignment.profile_id !== profileId))
    setError('')
    try {
      const { error: assignmentError } = routeId
        ? await client.from('line_assignments').upsert({ profile_id: profileId, route_id: routeId }, { onConflict: 'profile_id' })
        : await client.from('line_assignments').delete().eq('profile_id', profileId)
      if (assignmentError) throw assignmentError
    } catch (requestError) {
      setLineAssignments(previous)
      setError(errorMessage(requestError))
    }
  }

  const addPerson = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPersonError('')
    setAddingPerson(true)
    const form = new FormData(event.currentTarget)
    try {
      const fullName = String(form.get('full_name') ?? '').trim()
      const profileCode = String(form.get('profile_code') ?? '').trim().toUpperCase()
      const password = String(form.get('password') ?? '')
      const phoneDigits = String(form.get('phone') ?? '').replace(/\D/g, '').slice(0, 10)
      const phone = phoneDigits ? `+91${phoneDigits}` : ''
      const email = String(form.get('email') ?? '').trim().toLowerCase()
      if (!fullName || !password || !email) throw new Error('Full name, email, and temporary password are required.')
      if (!profileCode) throw new Error('Profile ID is required.')
      if (!isE164Phone(phone)) throw new Error('Enter the phone number in international format, for example +919876543210.')
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.')

      const created = await crmApi.createUser({
        email,
        password,
        full_name: fullName,
        phone: phone || null,
        profile_code: profileCode,
        role: personRole,
      })
      const createdProfileId =
        created.data?.data?.id ??
        created.data?.id ??
        created.data?.data?.user?.id ??
        created.data?.user?.id
      if (!createdProfileId) throw new Error(`Create-user returned no auth user id. Response: ${JSON.stringify(created.data)}`)
      if (personRole.startsWith('sales_') && personRoute) {
        const { error: assignmentError } = await client.from('line_assignments').upsert(
          { profile_id: createdProfileId, route_id: personRoute },
          { onConflict: 'profile_id' },
        )
        if (assignmentError) throw assignmentError
      }
      setShowAddPerson(false)
      setPersonRole('sales_agent')
      setPersonRoute('')
      await load()
      onChanged()
    } catch (requestError) {
      const message = errorMessage(requestError)
      if (String(message).toLowerCase().includes('active user session') || String(requestError).toLowerCase().includes('401')) {
        setPersonError('Cannot create person: the deployed crm-api session check failed. Redeploy crm-api and sign in again.')
      } else {
        setPersonError(message)
      }
    } finally {
      setAddingPerson(false)
    }
  }

  const assignablePeople = people.filter((person) => person.role !== 'head_office_admin')
  const displayedPeople = people.filter((person) => showInactivePeople || person.active)
  const inactivePeopleCount = people.filter((person) => !person.active).length
  const lineTabs = [
    { id: 'lines' as const, label: 'Lines' },
    { id: 'people' as const, label: 'People' },
  ]

  if (loading && routes.length === 0 && people.length === 0) return <PageLoadingSkeleton />

  return (
    <div className="stack page-content-enter">
      {error && <div className="error">{error}</div>}
      <div className={`lines-tabs ${activeLinesTab === 'people' ? 'lines-tabs--people' : ''}`} role="tablist" aria-label="Lines management">
        {lineTabs.map((tab) => (
          <button
            key={tab.id}
            id={`lines-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeLinesTab === tab.id}
            aria-controls="lines-tab-panel"
            className="lines-tab"
            onClick={() => setActiveLinesTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="lines-tab-panel" id="lines-tab-panel" role="tabpanel" aria-labelledby={`lines-tab-${activeLinesTab}`}>
      <section className={`demo-card lines-mobile-section ${activeLinesTab === 'lines' ? '' : 'lines-desktop-inactive'}`}>
        <div className="demo-card-head">
          <h2>Lines</h2>
          <button className="primary" onClick={() => { setError(''); setShowAddLine(true) }}><span aria-hidden="true">+</span>&nbsp; Add line</button>
        </div>
        <div className="table-wrap">
          <table className="demo-table lines-table mobile-cards-table">
            <thead><tr><th>Line</th><th>Beat No.</th><th>Assigned to</th><th>Active</th><th>Actions</th></tr></thead>
            <tbody>
              {routes.map((route) => {
                const isEditing = editingRouteId === route.id
                return (
                <tr key={route.id} className={isEditing ? 'record-editing' : ''}>
                  <td data-label="Line">{isEditing
                    ? <input className="record-edit-input" aria-label="Line name" autoFocus value={routeDraft?.name ?? ''} onChange={(event) => setRouteDraft((current) => current ? { ...current, name: event.target.value } : current)} />
                    : route.name}</td>
                  <td data-label="Beat number">{isEditing
                    ? <input className="record-edit-input" aria-label="Beat number" placeholder="Optional" value={routeDraft?.beatNo ?? ''} onChange={(event) => setRouteDraft((current) => current ? { ...current, beatNo: event.target.value } : current)} />
                    : route.beat_no || '—'}</td>
                  <td data-label="Assigned to">
                    <PeopleAssignmentPicker
                      routeId={route.id}
                      routeName={route.name}
                      people={assignablePeople}
                      routes={routes}
                      lineAssignments={lineAssignments}
                      onToggle={(profileId, selected) => void assignPerson(profileId, selected ? route.id : '')}
                    />
                  </td>
                  <td data-label="Active"><ActiveSwitch checked={Boolean(route.active)} onChange={(active) => {
                    const previous = routes
                    setRoutes((current) => current.map((item) => item.id === route.id ? { ...item, active } : item))
                    void client.from('routes').update({ active }).eq('id', route.id).then(({ error }: any) => {
                      if (error) {
                        setRoutes(previous)
                        setError(error.message)
                      }
                    })
                  }} label={route.name} /></td>
                  <td data-label="Actions">
                  <div className="record-row-actions">
                    {isEditing ? (
                      <>
                        <button type="button" className="record-save-button" disabled={savingRouteId === route.id} onClick={() => void saveRoute(route)}><Check size={14} />{savingRouteId === route.id ? 'Saving…' : 'Save'}</button>
                        <button type="button" className="record-cancel-button" disabled={savingRouteId === route.id} onClick={() => { setEditingRouteId(null); setRouteDraft(null); setError('') }}>Cancel</button>
                      </>
                    ) : (
                      <button type="button" className="record-edit-button" disabled={Boolean(editingRouteId)} onClick={() => {
                        setError('')
                        setEditingRouteId(route.id)
                        setRouteDraft({ name: route.name, beatNo: route.beat_no ?? '' })
                      }}><Pencil size={14} />Edit</button>
                    )}
                  </div>
                  </td>
                </tr>
                )
              })}
              {!routes.length && <tr><td colSpan={5} className="empty-state">No lines yet. Add a line to organize your routes.</td></tr>}
            </tbody>
          </table>
        </div>
        {showAddLine && createPortal(
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAddLine(false) }}>
            <form className="modal branded-modal branded-modal--compact" onSubmit={(event) => { event.preventDefault(); void addLine() }} onMouseDown={(event) => event.stopPropagation()}>
              <header className="branded-modal-header">
                <div className="branded-modal-icon"><Truck size={21} strokeWidth={1.8} /></div>
                <div className="branded-modal-title">
                  <span className="branded-modal-eyebrow">VEERA VIRUKSHA · ROUTES</span>
                  <h2>Add line</h2>
                  <p>Create a route line for organizing shops and sales visits.</p>
                </div>
                <button className="branded-modal-close" type="button" onClick={() => setShowAddLine(false)} aria-label="Close dialog"><X size={18} /></button>
              </header>
              <div className="branded-modal-body">
                {error && <div className="branded-modal-error" role="alert">{error}</div>}
                <section className="branded-modal-section">
                  <div className="branded-section-heading">
                    <span>01</span>
                    <div><h3>Line details</h3><p>Choose a clear name and optional beat reference.</p></div>
                  </div>
                  <div className="branded-modal-grid">
                    <label className="full-span">Line name<input placeholder="e.g. North Market" value={newLineName} onChange={(event) => setNewLineName(event.target.value)} required /></label>
                    <label className="full-span">Beat number <span className="field-optional">Optional</span><input placeholder="e.g. A1" value={newLineBeat} onChange={(event) => setNewLineBeat(event.target.value)} /></label>
                  </div>
                </section>
              </div>
              <footer className="branded-modal-footer">
                <div className="branded-security-note"><ShieldCheck size={17} /><span>Assign people and shops to this line after creation.</span></div>
                <div className="branded-modal-actions">
                  <button type="button" onClick={() => setShowAddLine(false)}>Cancel</button>
                  <button type="submit" className="primary"><Truck size={16} />Create line</button>
                </div>
              </footer>
            </form>
          </div>,
          document.body,
        )}
      </section>

      <section className={`demo-card lines-mobile-section ${activeLinesTab === 'people' ? '' : 'lines-desktop-inactive'}`}>
        <div className="demo-card-head">
          <h2>People</h2>
          <div className="demo-card-head-actions">
            {inactivePeopleCount > 0 && <button type="button" className="record-edit-button" onClick={() => setShowInactivePeople((current) => !current)}>{showInactivePeople ? 'Hide inactive' : `Show inactive (${inactivePeopleCount})`}</button>}
            <button className="primary" onClick={() => { setPersonError(''); setShowAddPerson(true) }}><span aria-hidden="true">+</span>&nbsp; Add person</button>
          </div>
        </div>
        <p className="muted small">Create a profile and assign its role and line.</p>
        {showAddPerson && createPortal(
          <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAddPerson(false) }}>
            <form className="modal branded-modal branded-modal--people" onSubmit={addPerson} onMouseDown={(event) => event.stopPropagation()}>
              <header className="branded-modal-header">
                <div className="branded-modal-icon"><UserPlus size={21} strokeWidth={1.8} /></div>
                <div className="branded-modal-title">
                  <span className="branded-modal-eyebrow">VEERA VIRUKSHA · TEAM ACCESS</span>
                  <h2>Add team member</h2>
                  <p>Create a Profile ID and secure sign-in for a new teammate.</p>
                </div>
                <button className="branded-modal-close" type="button" onClick={() => setShowAddPerson(false)} aria-label="Close dialog"><X size={18} /></button>
              </header>
              <div className="branded-modal-body">
                {personError && <div className="branded-modal-error" role="alert">{personError}</div>}
                <section className="branded-modal-section">
                  <div className="branded-section-heading">
                    <span>01</span>
                    <div><h3>Profile details</h3><p>How this teammate will appear in the system.</p></div>
                  </div>
                  <div className="branded-modal-grid">
                    <label>Full name<input name="full_name" autoComplete="name" placeholder="Enter full name" required /></label>
                    <label>Profile ID<input name="profile_code" autoCapitalize="characters" placeholder="e.g. VV-HO-001" required /></label>
                    <label>Role<Dropdown value={personRole} options={[{ value: 'sales_agent', label: 'Sales person' }, { value: 'sales_manager', label: 'Sales manager' }, { value: 'head_office_admin', label: 'Head Office' }]} onChange={(value) => setPersonRole(value as 'sales_agent' | 'sales_manager' | 'head_office_admin')} ariaLabel="Account role" preferBelow /></label>
                  </div>
                </section>
                <section className="branded-modal-section">
                  <div className="branded-section-heading">
                    <span>02</span>
                    <div><h3>Sign-in &amp; recovery</h3><p>Use an email address the teammate can access.</p></div>
                  </div>
                  <div className="branded-modal-grid">
                    <label>Email for recovery<input name="email" type="email" autoComplete="email" placeholder="name@company.com" required /></label>
                    <label>Temporary password<input name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required /></label>
                    <label>Phone number<PhoneNumberInput name="phone" required /></label>
                    {personRole.startsWith('sales_') && <label>Assigned line<Dropdown value={personRoute} placeholder="Unassigned" emptyOption="Unassigned" options={routes.map((route) => ({ value: route.id, label: `${route.code} · ${route.name}` }))} onChange={setPersonRoute} ariaLabel="Assigned line" preferBelow /></label>}
                  </div>
                </section>
              </div>
              <footer className="branded-modal-footer">
                <div className="branded-security-note"><ShieldCheck size={17} /><span>Passwords are securely managed by Supabase Auth.</span></div>
                <div className="branded-modal-actions">
                  <button type="button" onClick={() => setShowAddPerson(false)}>Cancel</button>
                  <button type="submit" className="primary" disabled={addingPerson}><UserPlus size={16} />{addingPerson ? 'Adding…' : 'Create account'}</button>
                </div>
              </footer>
            </form>
          </div>,
          document.body,
        )}
        <div className="table-wrap">
          <table className="demo-table people-table mobile-cards-table">
            <thead><tr><th>Profile ID</th><th>Name</th><th>Role</th><th>Email</th><th>Phone</th><th>Active</th><th>Actions</th></tr></thead>
            <tbody>
              {displayedPeople.map((person) => {
                const isEditing = editingPersonId === person.id
                return (
                <tr key={person.id} className={isEditing ? 'record-editing' : ''}>
                  <td data-label="Profile ID">{isEditing && personDraft
                    ? <input className="record-edit-input profile-id-edit" aria-label="Profile ID" autoFocus value={personDraft.profile_code} placeholder="Profile ID" onChange={(event) => setPersonDraft((current) => current ? { ...current, profile_code: event.target.value } : current)} />
                    : person.profile_code || '—'}</td>
                  <td data-label="Name">{isEditing && personDraft
                    ? <input className="record-edit-input" aria-label="Name" value={personDraft.full_name} onChange={(event) => setPersonDraft((current) => current ? { ...current, full_name: event.target.value } : current)} />
                    : person.full_name || '—'}</td>
                  <td data-label="Role">
                    {isEditing && personDraft ? (
                      <Dropdown
                        value={personDraft.role}
                        options={[{ value: 'sales_agent', label: 'Sales person' }, { value: 'head_office_admin', label: 'HO' }, { value: 'sales_manager', label: 'Sales manager' }]}
                        onChange={(value) => setPersonDraft((current) => current ? { ...current, role: value } : current)}
                        ariaLabel={`Role for ${person.full_name}`}
                        preferBelow
                      />
                    ) : person.role === 'head_office_admin' ? 'HO' : person.role === 'sales_manager' ? 'Sales manager' : 'Sales person'}
                  </td>
                  <td data-label="Email">{isEditing && personDraft
                    ? <input className="record-edit-input" type="email" aria-label="Email" value={personDraft.auth_email} onChange={(event) => setPersonDraft((current) => current ? { ...current, auth_email: event.target.value } : current)} />
                    : person.auth_email || '—'}</td>
                  <td data-label="Phone">{isEditing && personDraft
                    ? <PhoneNumberInput value={personDraft.phone} onChange={(phone) => setPersonDraft((current) => current ? { ...current, phone } : current)} />
                    : person.phone || '—'}</td>
                  <td data-label="Active">{isEditing && personDraft
                    ? <ActiveSwitch checked={personDraft.active} onChange={(active) => setPersonDraft((current) => current ? { ...current, active } : current)} label={person.full_name} />
                    : <span className={`record-status ${person.active ? 'is-active' : 'is-inactive'}`}>{person.active ? 'Active' : 'Inactive'}</span>}</td>
                  <td data-label="Actions">
                    <div className="record-row-actions">
                      {isEditing ? (
                        <>
                          <button type="button" className="record-save-button" disabled={savingPersonId === person.id} onClick={() => void savePerson(person)}><Check size={14} />{savingPersonId === person.id ? 'Saving…' : 'Save'}</button>
                          <button type="button" className="record-cancel-button" disabled={savingPersonId === person.id} onClick={() => { setEditingPersonId(null); setPersonDraft(null); setError('') }}>Cancel</button>
                        </>
                      ) : (
                        <button type="button" className="record-edit-button" disabled={Boolean(editingPersonId)} onClick={() => beginEditPerson(person)}><Pencil size={14} />Edit</button>
                      )}
                      {!isEditing && person.active && <button
                        type="button"
                        className="record-delete-button"
                        title="Remove from active People list"
                        aria-label={`Remove ${person.full_name} from active People list`}
                        disabled={savingPersonId === person.id || Boolean(editingPersonId)}
                        onClick={() => void archivePerson(person)}
                      ><Trash2 size={15} /></button>}
                    </div>
                  </td>
                </tr>
              )})}
              {!displayedPeople.length && <tr><td colSpan={7} className="empty-state">{showInactivePeople ? 'No people to show.' : 'No active people. Add a team member or show inactive people.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      </div>
    </div>
  )
}

function DashboardView({ client }: { client: any }) {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [period, setPeriod] = useState(30)
  const [shopSort, setShopSort] = useState<'sales_value' | 'pieces_sold' | 'cash_balance' | 'visits'>('sales_value')
  const [pendingVisits, setPendingVisits] = useState(0)
  const [pendingShops, setPendingShops] = useState(0)
  const [unverifiedUpi, setUnverifiedUpi] = useState(0)
  const [openDays, setOpenDays] = useState(0)
  const [salesPeople, setSalesPeople] = useState<any[]>([])
  const [shops, setShops] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [visits, setVisits] = useState<any[]>([])
  const [payments, setPayments] = useState<any[]>([])

  useEffect(() => {
    let cancelled = false
    const load = async (initial = false) => {
      if (initial) setLoading(true)
      else setRefreshing(true)
      setError('')
      try {
        const [
          peopleResult,
          assignmentResult,
          shopResult,
          productResult,
          pendingVisitResult,
          pendingShopResult,
          unverifiedUpiResult,
          openDayResult,
          completedVisitResult,
          paymentResult,
        ] = await Promise.all([
          client.from('profiles').select('id,full_name,phone,active,role,profile_code').eq('active', true).limit(1000),
          client.from('line_assignments').select('profile_id,routes(code,name)').limit(1000),
          client.from('shops').select('*').limit(500),
          client.from('products').select('*').order('name').limit(500),
          client.from('visits').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
          client.from('shops').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
          client.from('payments').select('id', { count: 'exact', head: true }).eq('method', 'upi').eq('status', 'pending'),
          client.from('profile_settlements').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
          client.from('visits').select('*').eq('status', 'approved').order('created_at', { ascending: false }).limit(500),
          client.from('payments').select('*').limit(1000),
        ])

        const results = [peopleResult, assignmentResult, shopResult, productResult]
        const failed = results.find((result) => result.error)
        if (failed?.error) throw failed.error

        if (!cancelled) {
          const routeByProfile = new Map((assignmentResult.data ?? []).map((assignment: {
            profile_id: string
            routes: { code?: string | null; name?: string | null } | null
          }): [string, string] => [
            assignment.profile_id,
            assignment.routes?.name ?? assignment.routes?.code ?? '—',
          ]))
          setSalesPeople((peopleResult.data ?? [])
            .filter((person: { role: string }) => person.role.startsWith('sales_'))
            .map((person: { id: string }) => ({ ...person, routeName: routeByProfile.get(person.id) ?? '—' })))
          setShops(shopResult.data ?? [])
          setProducts(productResult.data ?? [])
          setPendingVisits(pendingVisitResult.error ? 0 : pendingVisitResult.count ?? 0)
          setPendingShops(pendingShopResult.error ? 0 : pendingShopResult.count ?? 0)
          setUnverifiedUpi(unverifiedUpiResult.error ? 0 : unverifiedUpiResult.count ?? 0)
          setOpenDays(openDayResult.error ? 0 : openDayResult.count ?? 0)
          setVisits(completedVisitResult.error ? [] : completedVisitResult.data ?? [])
          setPayments(paymentResult.error ? [] : paymentResult.data ?? [])
        }
      } catch (requestError) {
        if (!cancelled) setError(errorMessage(requestError))
      } finally {
        if (!cancelled) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    }
    void load(refreshKey === 0)
    return () => {
      cancelled = true
    }
  }, [client, refreshKey])

  if (loading && salesPeople.length === 0 && shops.length === 0 && products.length === 0) {
    return <PageLoadingSkeleton />
  }

  const today = new Intl.DateTimeFormat('en-CA').format(new Date())
  const todayVisits = visits.filter((visit) => String(visit.visit_at ?? visit.created_at ?? '').startsWith(today))
  const todayPayments = payments.filter((payment) => String(payment.created_at ?? '').startsWith(today))
  const salesToday = todayVisits.reduce((sum, visit) => sum + Number(visit.subtotal ?? 0), 0)
  const collectionToday = todayPayments.reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0)
  const cashToday = todayPayments.filter((payment) => payment.method === 'cash').reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0)
  const upiToday = todayPayments.filter((payment) => payment.method === 'upi').reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0)
  const visitedShopIds = new Set(todayVisits.map((visit) => visit.shop_id).filter(Boolean))
  const routeCount = shops.length ? `${visitedShopIds.size} / ${shops.length}` : 'No shops'
  const routePercent = shops.length ? Math.round((visitedShopIds.size / shops.length) * 100) : 0
  const updatedTime = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="stack demo-dashboard">
      {error && <div className="error">{error}</div>}
      <section className="live-today">
        <div className="live-title">
          <span className="live-dot" />
          <strong>Live today</strong>
          <small>updated {updatedTime}</small>
          <button
            type="button"
            className={`dashboard-refresh ${refreshing ? 'is-refreshing' : ''}`}
            onClick={() => setRefreshKey((key) => key + 1)}
            aria-label="Refresh dashboard data"
            title="Refresh dashboard data"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 11a8 8 0 1 0-2.34 5.66M20 11V5m0 6h-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <div className="live-kpis">
          <article className="sales-today">
            <span>Sales today</span>
            <strong>{formatCurrency(salesToday)}</strong>
            <small>{pendingVisits} bills · no approval summary</small>
          </article>
          <article>
            <span>Collection today</span>
            <strong>{formatCurrency(collectionToday)}</strong>
            <small>Cash {formatCurrency(cashToday)} · UPI {formatCurrency(upiToday)}</small>
          </article>
          <article>
            <span>Credit given today</span>
            <strong>{formatCurrency(0)}</strong>
            <small>{shops.length ? '0 shops took credit' : 'No shops yet. Add shops to see activity.'}</small>
          </article>
          <article>
            <span>Total outstanding</span>
            <strong>{formatCurrency(0)}</strong>
            <small>{shops.length ? '0 shops over limit' : 'No shops yet. Add shops to see credit status.'}</small>
          </article>
          <article>
            <span>Shops visited</span>
            <strong>{shops.length ? routeCount : '—'}</strong>
            <small>{shops.length ? `${routePercent}% of today's routes` : 'No shops yet. Add shops to see route coverage.'}</small>
            {shops.length > 0 && <div className="route-progress"><i style={{ width: `${routePercent}%` }} /></div>}
          </article>
        </div>
      </section>
      <div className="period-row">
        <span className="muted">Analysis period</span>
        <Dropdown
          value={period}
          options={[{ value: 7, label: 'Last 7 days' }, { value: 30, label: 'Last 30 days' }, { value: 90, label: 'Last 90 days' }]}
          onChange={(value) => setPeriod(Number(value))}
          ariaLabel="Analysis period"
        />
      </div>
      <section className="demo-card">
        <h2>Needs action</h2>
        <div className="needs-action">
          <button><strong>{pendingVisits}</strong><span>Visits to approve</span></button>
          <button><strong>{pendingShops}</strong><span>New shops</span></button>
          <button><strong>{unverifiedUpi}</strong><span>UPI to verify</span></button>
          <button><strong>{openDays}</strong><span>Unsettled days</span></button>
        </div>
      </section>

      <section className="demo-card">
        <h2>Today by sales person</h2>
        <div className="table-wrap">
          <table className="demo-table">
            <thead><tr><th>Person</th><th>Line</th><th>Visits</th><th>Sales</th></tr></thead>
            <tbody>
              {salesPeople.map((person) => {
                const personVisits = todayVisits.filter((visit) => visit.profile_id === person.id)
                const sales = personVisits.reduce((sum, visit) => sum + Number(visit.subtotal ?? 0), 0)
                return (
                  <tr key={person.id}>
                    <td><strong>{person.full_name ?? '—'}</strong></td>
                    <td>{person.routeName}</td>
                    <td>{personVisits.length}</td>
                    <td>{formatCurrency(sales)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!salesPeople.length && <div className="empty-state">No sales people yet. Add a team member with a sales role to get started.</div>}
        </div>
      </section>

      <section className="demo-card">
        <h2>Outstanding: {formatCurrency(0)}</h2>
        <div className="empty">No balance summary available in the configured tables.</div>
      </section>

      <section className="demo-card">
        <h2>Shops: big and small players</h2>
        <div className="row small dashboard-sort">
          <span>Sort by:</span>
          {([
            ['sales_value', 'Sales'],
            ['pieces_sold', 'Sold on shelf'],
            ['cash_balance', 'Balance'],
            ['visits', 'Visits'],
          ] as const).map(([value, label]) => (
            <button key={value} className={shopSort === value ? 'active' : ''} onClick={() => setShopSort(value)}>{label}</button>
          ))}
        </div>
        <div className="table-wrap">
          <table className="demo-table"><thead><tr><th>#</th><th>Shop</th><th>Sales</th><th>Supplied</th><th>Sold (count)</th><th>Balance</th></tr></thead>
            <tbody>{shops.map((shop, index) => <tr key={shop.id}><td>{index + 1}</td><td><strong>{shop.name}</strong></td><td>—</td><td>—</td><td>—</td><td>{formatCurrency(shop.credit_limit)}</td></tr>)}</tbody>
          </table>
          {!shops.length && <div className="empty-state">No shops yet. Add a shop to get started.</div>}
        </div>
        <p className="muted small">“Sold (count)” is what left the shop's shelf between weekly counts.</p>
      </section>

      <section className="demo-card">
        <h2>Product-wise sales</h2>
        <div className="table-wrap">
          <table className="demo-table"><thead><tr><th>Product</th><th>Sold</th><th>Free</th><th>Value</th></tr></thead>
            <tbody>
              {products.map((product) => <tr key={product.id}><td>{product.name}</td><td>—</td><td>—</td><td>—</td></tr>)}
              {!products.length && <tr><td colSpan={4} className="empty-state">No products yet. Add a product to get started.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="demo-card">
        <h2>Replacement flags (0)</h2>
        <p className="muted small">Nothing unusual.</p>
      </section>
    </div>
  )
}

function LoadingScreen() {
  const [animationComplete, setAnimationComplete] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setAnimationComplete(true), 800)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <main className="loading loading-splash" role="status" aria-live="polite">
      <div className="loading-brand-stage" aria-hidden="true">
        <span className="loading-orbit loading-orbit--outer" />
        <span className="loading-orbit loading-orbit--inner" />
        <span className="loading-logo-shadow" />
        <span className="loading-logo-card"><img src="/veera-viruksha-logo.png" alt="" /></span>
      </div>
      <div className="loading-copy">
        <strong>Veera Viruksha</strong>
        <span>{animationComplete ? 'Still preparing your workspace...' : 'Preparing your workspace...'}</span>
      </div>
    </main>
  )
}

function PageLoadingSkeleton() {
  return (
    <div className="page-loading-skeleton" role="status" aria-label="Loading page">
      <span />
      <span />
      <span />
    </div>
  )
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [sessionInitialized, setSessionInitialized] = useState(false)
  const [profileRefreshVersion, setProfileRefreshVersion] = useState(0)
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [active, setActive] = useState(getPageFromUrl)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const mobileNavRef = useRef<HTMLElement | null>(null)
  const navActiveIndicatorRef = useRef<HTMLSpanElement | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingAnimationComplete, setLoadingAnimationComplete] = useState(false)
  const [authError, setAuthError] = useState('')
  const [pageError, setPageError] = useState('')
  const [rows, setRows] = useState<Record<string, unknown>[]>([])
  const [rowsLoading, setRowsLoading] = useState(() => !dedicatedPages.has(getPageFromUrl()))
  const sessionUserId = session?.user.id
  const sessionInitializedRef = useRef(false)
  const profileRef = useRef<Profile | null>(null)
  const lastAuthUserIdRef = useRef<string | null>(null)
  const rowsRequestIdRef = useRef(0)

  const updateNavActiveIndicator = useCallback(() => {
    const activeButton = mobileNavRef.current?.querySelector<HTMLButtonElement>('button.active')
    const indicator = navActiveIndicatorRef.current
    if (!activeButton || !indicator) return
    indicator.style.width = `${activeButton.offsetWidth}px`
    indicator.style.transform = `translateX(${activeButton.offsetLeft}px)`
  }, [])

  const setNavActiveIndicator = useCallback((indicator: HTMLSpanElement | null) => {
    navActiveIndicatorRef.current = indicator
    if (indicator) window.requestAnimationFrame(updateNavActiveIndicator)
  }, [updateNavActiveIndicator])

  useEffect(() => { profileRef.current = profile }, [profile])

  useEffect(() => {
    const navElement = mobileNavRef.current
    updateNavActiveIndicator()
    navElement?.querySelector('button.active')?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    })
    window.addEventListener('resize', updateNavActiveIndicator)
    return () => window.removeEventListener('resize', updateNavActiveIndicator)
  }, [active, profile, sessionInitialized, updateNavActiveIndicator])

  useEffect(() => {
    const restorePageFromUrl = () => {
      const page = getPageFromUrl()
      rowsRequestIdRef.current += 1
      setRows([])
      setRowsLoading(!dedicatedPages.has(page))
      setActive(page)
    }
    window.addEventListener('popstate', restorePageFromUrl)
    return () => window.removeEventListener('popstate', restorePageFromUrl)
  }, [])

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    let active = true
    if (window.location.hash.includes('type=recovery')) setRecoveryMode(true)
    const startupTimeout = window.setTimeout(() => {
      if (!active || sessionInitializedRef.current) return
      setAuthError('Session check timed out. Please try again.')
      setLoading(false)
      sessionInitializedRef.current = true
      setSessionInitialized(true)
    }, 6000)
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      window.clearTimeout(startupTimeout)
      const nextUserId = nextSession?.user.id ?? null
      if (nextUserId !== lastAuthUserIdRef.current) {
        lastAuthUserIdRef.current = nextUserId
        setLoadingAnimationComplete(false)
      }
      setSession(nextSession)
      sessionInitializedRef.current = true
      setSessionInitialized(true)
      setAuthError('')
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true)
    })
    return () => {
      active = false
      window.clearTimeout(startupTimeout)
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!sessionUserId) return
    const timer = window.setTimeout(() => setLoadingAnimationComplete(true), 800)
    return () => window.clearTimeout(timer)
  }, [sessionUserId])

  useEffect(() => {
    if (!session) {
      saveAccessToken(null)
      setLoading(false)
      setProfile(null)
      profileRef.current = null
      return
    }
    saveAccessToken(session.access_token)
    const hasLoadedProfile = profile?.id === session.user.id
    if (hasLoadedProfile && profileRefreshVersion === 0) return
    if (!hasLoadedProfile) setLoading(true)
    if (!supabase) {
      setAuthError('Supabase frontend environment variables are not configured.')
      setLoading(false)
      return
    }

    let cancelled = false
    const loadProfile = async () => {
      try {
        const { data, error } = await withTimeout(
          Promise.resolve(
            supabase
              .from('profiles')
              .select('id,full_name,phone,role,active')
              .eq('id', session.user.id)
              .single(),
          ),
          6000,
          'Profile loading timed out. Check your connection and try again.',
        )

        if (cancelled) return
        if (error) {
          throw error
        } else {
          setProfile(data)
          profileRef.current = data
          setAuthError('')
          setPageError('')
        }
      } catch (profileError) {
        if (cancelled) return
        const message = errorMessage(profileError)
        if (hasLoadedProfile) {
          setPageError(`Could not refresh your profile: ${message}`)
        } else {
          setProfile(null)
          profileRef.current = null
          setAuthError(message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void loadProfile()
    return () => {
      cancelled = true
    }
  }, [session, profile?.id, profileRefreshVersion])

  const loadPage = async (page: string, clearExisting = true) => {
    const requestId = ++rowsRequestIdRef.current
    setPageError('')
    if (clearExisting) setRows([])
    setRowsLoading(true)
    const updateRows = (nextRows: Record<string, unknown>[]) => {
      if (requestId === rowsRequestIdRef.current) setRows(nextRows)
    }
    try {
      if (!supabase) throw new Error('Supabase frontend environment variables are not configured.')
      if (page === 'Dashboard') {
        // DashboardView reads live totals directly.
      } else if (page === 'People') {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .order('full_name')
          .limit(1000)
        if (error) throw error
        updateRows((data ?? []).filter((person) => person.role.startsWith('sales_')))
      } else if (page === 'Shops') {
        const { data, error } = await supabase
          .from('shops')
          .select('*,routes(code,name)')
          .limit(100)
        if (error) throw error
        updateRows(data ?? [])
      } else if (page === 'Products') {
        const { data, error } = await supabase.from('products').select('*').limit(100)
        if (error) throw error
        updateRows(data ?? [])
      } else if (page === 'Issue stock') {
        const { data, error } = await supabase
          .from('profile_stock')
          .select('*,products(sku,name),profiles(profile_code,full_name)')
          .limit(100)
        if (error) throw error
        updateRows(data ?? [])
      } else if (page === 'Approvals') {
        const { data, error } = await supabase
          .from('visits')
          .select('*,shops(name),profiles(profile_code,full_name)')
          .eq('status', 'pending')
          .limit(100)
        if (error) throw error
        updateRows(data ?? [])
      } else if (page === 'Settle') {
        const { data, error } = await supabase
          .from('profile_settlements')
          .select('*,profiles(profile_code,full_name)')
          .limit(100)
        if (error) throw error
        updateRows(data ?? [])
      } else if (page === 'UPI') {
        const { data, error } = await supabase
          .from('payments')
          .select('*')
          .eq('method', 'upi')
          .limit(100)
        if (error) throw error
        updateRows(data ?? [])
      } else if (page === 'Lines') {
        const { data, error } = await supabase
          .from('routes')
          .select('*,line_assignments(profile_id,profiles(full_name,phone,active))')
          .limit(100)
        if (error) throw error
        updateRows(data ?? [])
      } else if (page === 'Settings') {
        const { data, error } = await supabase
          .from('settings')
          .select('*')
          .limit(100)
        if (error) throw error
        updateRows(data ?? [])
      }
    } catch (requestError) {
      if (requestId === rowsRequestIdRef.current) setPageError(errorMessage(requestError))
    } finally {
      if (requestId === rowsRequestIdRef.current) setRowsLoading(false)
    }
  }

  useEffect(() => {
    if (
      session &&
      profile &&
      ['head_office_admin', 'sales_manager'].includes(profile.role ?? '') &&
      !dedicatedPages.has(active)
    ) {
      void loadPage(active, true)
    }
  }, [active, session, profile])

  const retrySession = async () => {
    if (!supabase) return
    setAuthError('')
    setPageError('')
    setLoading(!profileRef.current)
    try {
      const { data, error } = await withTimeout(
        supabase.auth.getSession(),
        6000,
        'Session check timed out. Please try again.',
      )
      if (error) throw error
      setSession(data.session)
      sessionInitializedRef.current = true
      setSessionInitialized(true)
      if (data.session) {
        setProfileRefreshVersion((version) => version + 1)
        if (!profileRef.current) setLoading(true)
      } else {
        setLoading(false)
      }
    } catch (sessionError) {
      setAuthError(errorMessage(sessionError))
      setLoading(false)
      sessionInitializedRef.current = true
      setSessionInitialized(true)
    }
  }

  if (!supabase) return <Login onRecoveryModeChange={setRecoveryMode} recoveryMode={recoveryMode} />
  if (!sessionInitialized || loading || (session && !loadingAnimationComplete)) return <LoadingScreen />
  if (authError) {
    return (
      <main className="loading">
        <div className="error">{authError}</div>
        <button className="primary" onClick={() => void retrySession()}>Try again</button>
        {session && <button onClick={() => void supabase.auth.signOut()}>Sign out</button>}
      </main>
    )
  }
  if (recoveryMode || !session) return <Login onRecoveryModeChange={setRecoveryMode} recoveryMode={recoveryMode} />
  if (!['head_office_admin', 'sales_manager'].includes(profile?.role ?? '')) return <main className="loading"><div className="error">This portal is restricted to Head Office users.</div><button onClick={() => supabase.auth.signOut()}>Sign out</button></main>

  const selectPage = (page: string) => {
    if (page !== active) {
      window.scrollTo(0, 0)
      setPageError('')
      rowsRequestIdRef.current += 1
      if (dedicatedPages.has(page)) {
        setRowsLoading(false)
        setRows([])
      } else {
        setRowsLoading(true)
        setRows([])
      }
      const nextUrl = new URL(window.location.href)
      if (page === 'Dashboard') nextUrl.searchParams.delete('page')
      else nextUrl.searchParams.set('page', page)
      window.history.pushState({ page }, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`)
      setActive(page)
    }
    setSidebarOpen(false)
  }
  const columns = rows.length ? Object.keys(rows[0]).filter((key) => !['id', 'created_at', 'updated_at'].includes(key)).slice(0, 8) : []

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${sidebarOpen ? 'nav-open' : ''}`}>
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand"><img className="sidebar-logo" src="/veera-viruksha-logo.png" alt="" /><div><strong>Veera Viruksha</strong><span>Head Office</span></div></div>
        <button
          type="button"
          className="sidebar-collapse-button"
          onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          aria-label={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          aria-expanded={!sidebarCollapsed}
          title={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
        >
          <MoreVertical className="sidebar-collapse-dots" size={18} aria-hidden="true" />
          {sidebarCollapsed
            ? <PanelLeftOpen className="sidebar-collapse-icon" size={17} aria-hidden="true" />
            : <PanelLeftClose className="sidebar-collapse-icon" size={17} aria-hidden="true" />}
        </button>
        <nav ref={mobileNavRef}>
          <span ref={setNavActiveIndicator} className="nav-active-indicator" aria-hidden="true" />
          {nav.map(({ label, icon: Icon }) => <button key={label} className={active === label ? 'active' : ''} onClick={() => selectPage(label)} aria-label={label} title={sidebarCollapsed ? label : undefined}><Icon size={18} /><span>{label}</span></button>)}
        </nav>
        <div className="sidebar-foot"><button type="button" className="sign-out-button" aria-label="Sign out" onClick={() => supabase.auth.signOut()}><LogOut size={18} aria-hidden="true" /><span className="sign-out-tooltip" aria-hidden="true">Sign out</span></button><div className="profile"><div className="avatar">{profile?.full_name?.[0]?.toUpperCase() ?? 'H'}</div><div><strong>{profile?.full_name ?? 'Head Office'}</strong><span>{profile?.role}</span></div></div></div>
      </aside>
      {sidebarOpen && <button className="backdrop" onClick={() => setSidebarOpen(false)} />}
      <main>
        <header className="topbar"><button type="button" className="menu-button" aria-label={sidebarOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((open) => !open)}><span className="menu-icon" aria-hidden="true"><i /><i /><i /></span></button><div className="page-title"><span>Head Office</span><h1>{active}</h1></div></header>
        <div className="content">
          <div key={active} className="page-enter">
            {pageError && <div className="error">{pageError}</div>}
            {active === 'Dashboard' && (
              supabase ? <DashboardView client={supabase} /> : null
            )}
            {active === 'Issue stock' ? <IssueStock refreshVersion={0} /> :
             active === 'Lines' && supabase ? <LinesPeoplePage client={supabase} onChanged={() => loadPage(active)} refreshVersion={0} /> :
             active === 'Products' && supabase ? <ProductsPage client={supabase} refreshVersion={0} /> :
             active === 'Shops' && supabase ? <ShopsPage client={supabase} refreshVersion={0} /> :
             active === 'Settings' && supabase ? <SettingsPage client={supabase} /> :
             active !== 'Dashboard' && (
              <section className="panel table-panel">
                <div className="panel-head">
                  <div><h2>{active}</h2><p>{rows.length} records</p></div>
                </div>
                {rowsLoading ? <PageLoadingSkeleton /> : !rows.length ? <div className="empty">No records.</div> : (
                  <div className="table-wrap"><table><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index}>{columns.map((column) => <td key={column}>{typeof row[column] === 'object' ? JSON.stringify(row[column]) : String(row[column] ?? '—')}</td>)}</tr>)}</tbody></table></div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

export default App
