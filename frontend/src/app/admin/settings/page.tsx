'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { MediaPicker } from '@/components/MediaPicker';
import { SOCIAL_PLATFORMS, SOCIAL_ICON_MAP } from '@/lib/socialIcons';

type TabKey =
  | 'general'
  | 'contact'
  | 'social'
  | 'email'
  | 'emailTemplates'
  | 'seo'
  | 'notifications'
  | 'telegram'
  | 'sessions'
  | 'application'
  | 'payments';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'general', label: 'General & Branding' },
  { key: 'contact', label: 'Contact Info' },
  { key: 'social', label: 'Social Links' },
  { key: 'payments', label: 'Payments' },
  { key: 'email', label: 'SMTP / Email' },
  { key: 'emailTemplates', label: 'Email Templates' },
  { key: 'seo', label: 'SEO & Meta' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'telegram', label: 'Telegram Bot' },
  { key: 'sessions', label: 'Sessions' },
  { key: 'application', label: 'Application' },
];

export default function AdminSettings() {
  const [active, setActive] = useState<TabKey>('general');
  const [settings, setSettings] = useState<Record<string, any> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get<{ settings: Record<string, any> }>('/settings');
      setSettings(data.settings);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load settings');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (cat: string, key: string, value: any) =>
    setSettings((s) => (s ? { ...s, [cat]: { ...s[cat], [key]: value } } : s));

  if (error) return <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>;
  if (!settings) return <p className="text-ink-soft">Loading…</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <nav className="card h-fit p-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
              active === t.key ? 'bg-brand-50 text-brand-700' : 'text-ink hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div>
        {active === 'general' && <GeneralTab data={settings.general} set={(k: string, v: any) => setField('general', k, v)} />}
        {active === 'contact' && <ContactTab data={settings.general} set={(k: string, v: any) => setField('general', k, v)} />}
        {active === 'social' && <SocialTab data={settings.general} set={(k: string, v: any) => setField('general', k, v)} />}
        {active === 'email' && <EmailTab data={settings.email} set={(k: string, v: any) => setField('email', k, v)} />}
        {active === 'emailTemplates' && (
          <EmailTemplatesTab data={settings.email_templates} setField={setField} />
        )}
        {active === 'seo' && <SeoTab data={settings.seo} set={(k: string, v: any) => setField('seo', k, v)} />}
        {active === 'notifications' && (
          <NotificationsTab data={settings.notifications} set={(k: string, v: any) => setField('notifications', k, v)} />
        )}
        {active === 'telegram' && (
          <TelegramTab data={settings.telegram} set={(k: string, v: any) => setField('telegram', k, v)} />
        )}
        {active === 'application' && (
          <ApplicationTab data={settings.application} set={(k: string, v: any) => setField('application', k, v)} />
        )}
        {active === 'payments' && (
          <PaymentsTab data={settings.payments} set={(k: string, v: any) => setField('payments', k, v)} />
        )}
        {active === 'sessions' && <SessionsTab />}
      </div>
    </div>
  );
}

/* ---------- shared field components ---------- */

function Text({ label, value, onChange, type = 'text', placeholder, hint }: any) {
  return (
    <div>
      <label className="label">{label}</label>
      <input type={type} className="input" value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

function NumberField({ label, value, onChange, hint, suffix }: any) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-2">
        <input type="number" className="input" value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} />
        {suffix && <span className="text-sm text-ink-soft">{suffix}</span>}
      </div>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

function Textarea({ label, value, onChange, rows = 3 }: any) {
  return (
    <div>
      <label className="label">{label}</label>
      <textarea className="input" rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function CodeArea({ label, value, onChange, placeholder }: any) {
  return (
    <div>
      <label className="label">{label}</label>
      <textarea
        className="input font-mono text-xs"
        rows={4}
        spellCheck={false}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function Toggle({ label, value, onChange, hint }: any) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-lg border border-gray-200 p-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-ink-soft">{hint}</span>}
      </span>
      <button
        type="button"
        onClick={() => onChange(!value)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${value ? 'bg-brand-600' : 'bg-gray-300'}`}
        aria-pressed={value}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${value ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </label>
  );
}

// Active / Inactive radio pair for enabling a payment method.
function ActiveRadio({ label, hint, value, onChange }: any) {
  return (
    <div className="rounded-lg border border-gray-200 p-3">
      <p className="text-sm font-medium">{label}</p>
      {hint && <p className="mb-2 text-xs text-ink-soft">{hint}</p>}
      <div className="mt-2 flex gap-5">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="radio" checked={value === true} onChange={() => onChange(true)} className="h-4 w-4 accent-brand-600" />
          <span className="font-medium text-green-700">Active</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="radio" checked={value === false} onChange={() => onChange(false)} className="h-4 w-4 accent-gray-500" />
          <span className="font-medium text-ink-soft">Inactive</span>
        </label>
      </div>
    </div>
  );
}

function ImageField({ label, value, onChange }: any) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex items-center gap-3">
        {value ? (
          <div className="relative h-16 w-16 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onChange('')} className="absolute right-0 top-0 flex h-5 w-5 items-center justify-center bg-black/60 text-xs text-white">✕</button>
          </div>
        ) : null}
        <button type="button" onClick={() => setOpen(true)} className="btn-outline">
          {value ? 'Change' : 'Select image'}
        </button>
      </div>
      {open && <MediaPicker onClose={() => setOpen(false)} onSelect={(urls) => onChange(urls[0])} />}
    </div>
  );
}

// A card wrapper with a Save button bound to a category.
function SettingsForm({ title, category, buildPayload, children }: any) {
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api.put(`/settings/${category}`, buildPayload());
      setMsg('Saved');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="card p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold">{title}</h2>
        {msg && <span className="text-sm text-brand-700">{msg}</span>}
      </div>
      <div className="space-y-4">{children}</div>
      <div className="mt-6 flex justify-end">
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}

/* ---------- tabs ---------- */

function GeneralTab({ data, set }: any) {
  return (
    <SettingsForm
      title="General & Branding"
      category="general"
      buildPayload={() => ({
        site_name: data.site_name,
        tagline: data.tagline,
        logo_url: data.logo_url,
        favicon_url: data.favicon_url,
        currency: data.currency,
        currency_symbol: data.currency_symbol,
        maintenance_mode: data.maintenance_mode,
        maintenance_message: data.maintenance_message,
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <ImageField label="Logo" value={data.logo_url} onChange={(v: string) => set('logo_url', v)} />
          <p className="mt-1 text-xs text-ink-soft">
            Shown in the storefront header. Recommended ~200×60px (displayed 36px tall), PNG/SVG with a transparent
            background. Leave blank for the text logo.
          </p>
          {/* Header preview — how the logo appears in the storefront header */}
          <div className="mt-2">
            <span className="mb-1 block text-xs font-semibold text-ink-soft">Header preview</span>
            <div className="flex h-16 items-center justify-center rounded-lg border border-gray-200 bg-white">
              {data.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.logo_url} alt="Logo preview" className="h-9 w-auto object-contain" />
              ) : (
                <span className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">DD</span>
                  <span>Accessories</span>
                </span>
              )}
            </div>
          </div>
        </div>
        <div>
          <ImageField label="Favicon" value={data.favicon_url} onChange={(v: string) => set('favicon_url', v)} />
          <p className="mt-1 text-xs text-ink-soft">
            Browser tab icon. Use a square image, recommended 32×32px or 64×64px (PNG/ICO/SVG).
          </p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="Site name" value={data.site_name} onChange={(v: string) => set('site_name', v)} />
        <Text label="Tagline" value={data.tagline} onChange={(v: string) => set('tagline', v)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="Currency code" value={data.currency} onChange={(v: string) => set('currency', v)} hint="e.g. INR, USD" />
        <Text label="Currency symbol" value={data.currency_symbol} onChange={(v: string) => set('currency_symbol', v)} />
      </div>
      <Toggle label="Maintenance mode" hint="Shows a maintenance banner on the storefront." value={data.maintenance_mode} onChange={(v: boolean) => set('maintenance_mode', v)} />
      <Textarea label="Maintenance message" value={data.maintenance_message} onChange={(v: string) => set('maintenance_message', v)} />
      <p className="text-xs text-ink-soft">Email, phone, address and business hours are managed in the Contact Info tab.</p>
    </SettingsForm>
  );
}

function ContactTab({ data, set }: any) {
  return (
    <SettingsForm
      title="Contact Info"
      category="general"
      buildPayload={() => ({
        support_email: data.support_email,
        support_phone: data.support_phone,
        address: data.address,
        business_hours: data.business_hours,
      })}
    >
      <p className="text-sm text-ink-soft">
        These details appear on the public <strong>Contact</strong> page and in order emails.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="Email" value={data.support_email} onChange={(v: string) => set('support_email', v)} placeholder="support@ddaccessories.com" />
        <Text label="Phone" value={data.support_phone} onChange={(v: string) => set('support_phone', v)} placeholder="+91 90000 00000" />
      </div>
      <Textarea label="Address" value={data.address} onChange={(v: string) => set('address', v)} />
      <Text label="Business hours" value={data.business_hours} onChange={(v: string) => set('business_hours', v)} placeholder="Mon–Sat, 10:00 AM – 7:00 PM IST" />
    </SettingsForm>
  );
}

type SocialLink = { platform: string; href: string; enabled: boolean };

function SocialTab({ data, set }: any) {
  const links: SocialLink[] = Array.isArray(data.social_links) ? data.social_links : [];
  const setLinks = (next: SocialLink[]) => set('social_links', next);
  const update = (i: number, patch: Partial<SocialLink>) =>
    setLinks(links.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= links.length) return;
    const next = [...links];
    [next[i], next[j]] = [next[j], next[i]];
    setLinks(next);
  };

  return (
    <SettingsForm
      title="Social Links"
      category="general"
      buildPayload={() => ({
        social_links: links
          .filter((l) => l.platform)
          .map((l) => ({ platform: l.platform, href: (l.href || '').trim(), enabled: l.enabled !== false })),
      })}
    >
      <p className="text-sm text-ink-soft">
        Social media icons shown in the storefront footer. Pick a platform, paste your profile URL, and toggle each on
        or off. Only enabled links with a URL are shown.
      </p>

      <div className="space-y-2">
        {links.length === 0 && (
          <p className="rounded-lg border border-dashed border-gray-300 p-4 text-center text-sm text-ink-soft">
            No social links yet. Add one below.
          </p>
        )}
        {links.map((l, i) => {
          const icon = SOCIAL_ICON_MAP[l.platform];
          return (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-2">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                {icon ? (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d={icon.path} />
                  </svg>
                ) : (
                  <span className="text-xs">?</span>
                )}
              </span>
              <select
                className="input w-auto min-w-[9rem]"
                value={l.platform}
                onChange={(e) => update(i, { platform: e.target.value })}
              >
                {!SOCIAL_ICON_MAP[l.platform] && <option value={l.platform}>{l.platform || 'Select…'}</option>}
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
              <input
                className="input flex-1"
                placeholder={icon?.placeholder || 'https://…'}
                value={l.href ?? ''}
                onChange={(e) => update(i, { href: e.target.value })}
              />
              <button
                type="button"
                onClick={() => update(i, { enabled: l.enabled === false })}
                className={`shrink-0 rounded-lg px-2.5 py-2 text-xs font-medium ${
                  l.enabled !== false ? 'bg-brand-100 text-brand-700' : 'bg-gray-200 text-gray-500'
                }`}
                aria-pressed={l.enabled !== false}
              >
                {l.enabled !== false ? 'Shown' : 'Hidden'}
              </button>
              <div className="flex shrink-0">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  className="flex h-9 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-ink disabled:opacity-30"
                  aria-label="Move up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === links.length - 1}
                  className="flex h-9 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-ink disabled:opacity-30"
                  aria-label="Move down"
                >
                  ↓
                </button>
              </div>
              <button
                type="button"
                onClick={() => setLinks(links.filter((_, idx) => idx !== i))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                aria-label="Remove link"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => {
          // Default to the first platform not already present, else Instagram.
          const used = new Set(links.map((l) => l.platform));
          const next = SOCIAL_PLATFORMS.find((p) => !used.has(p.key)) || SOCIAL_PLATFORMS[0];
          setLinks([...links, { platform: next.key, href: '', enabled: true }]);
        }}
        className="text-sm font-medium text-brand-700 hover:underline"
      >
        + Add social link
      </button>
    </SettingsForm>
  );
}

function EmailTab({ data, set }: any) {
  const [testTo, setTestTo] = useState('');
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const sendTest = async () => {
    setTestMsg(null);
    try {
      await api.post('/settings/email/test', { to: testTo });
      setTestMsg(`Sent to ${testTo}`);
    } catch (e) {
      setTestMsg(e instanceof Error ? e.message : 'Failed');
    }
  };
  return (
    <SettingsForm
      title="SMTP / Email"
      category="email"
      buildPayload={() => {
        const p: any = {
          enabled: data.enabled,
          smtp_host: data.smtp_host,
          smtp_port: data.smtp_port,
          smtp_secure: data.smtp_secure,
          smtp_user: data.smtp_user,
          from_name: data.from_name,
          from_email: data.from_email,
        };
        if (data.smtp_password) p.smtp_password = data.smtp_password; // only send if changed
        return p;
      }}
    >
      <Toggle label="Enable transactional emails" hint="Order confirmations and notifications." value={data.enabled} onChange={(v: boolean) => set('enabled', v)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="SMTP host" value={data.smtp_host} onChange={(v: string) => set('smtp_host', v)} placeholder="smtp.yourhost.com" />
        <NumberField label="SMTP port" value={data.smtp_port} onChange={(v: number) => set('smtp_port', v)} hint="587 (TLS) or 465 (SSL)" />
      </div>
      <Toggle label="Use SSL/TLS (secure)" value={data.smtp_secure} onChange={(v: boolean) => set('smtp_secure', v)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="SMTP username" value={data.smtp_user} onChange={(v: string) => set('smtp_user', v)} />
        <Text
          label="SMTP password"
          type="password"
          value={data.smtp_password}
          onChange={(v: string) => set('smtp_password', v)}
          placeholder={data.smtp_password_set ? '•••••• (unchanged)' : ''}
          hint={data.smtp_password_set ? 'Leave blank to keep the current password.' : undefined}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="From name" value={data.from_name} onChange={(v: string) => set('from_name', v)} />
        <Text label="From email" value={data.from_email} onChange={(v: string) => set('from_email', v)} />
      </div>

      <div className="rounded-lg bg-gray-50 p-4">
        <p className="mb-2 text-sm font-medium">Send a test email</p>
        <div className="flex flex-wrap gap-2">
          <input className="input flex-1" placeholder="you@example.com" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
          <button type="button" onClick={sendTest} disabled={!testTo} className="btn-outline">Send test</button>
        </div>
        {testMsg && <p className="mt-2 text-sm text-brand-700">{testMsg}</p>}
        <p className="mt-2 text-xs text-ink-soft">Save your SMTP settings first. Uses the stored configuration.</p>
      </div>
    </SettingsForm>
  );
}

/* ---------- Email templates ---------- */

const TEMPLATE_META: { key: string; label: string; to: string; hint: string }[] = [
  { key: 'order_placed', label: 'Order placed', to: 'Customer', hint: 'Sent the moment an order is placed.' },
  { key: 'admin_new_order', label: 'New order (admin)', to: 'Store / admin email', hint: 'Alert to you when an order comes in.' },
  { key: 'order_confirmed', label: 'Order confirmed / paid', to: 'Customer', hint: 'Sent when payment succeeds or COD is confirmed.' },
  { key: 'order_shipped', label: 'Order shipped', to: 'Customer', hint: 'Sent when an order is marked shipped.' },
];

// Tokens offered as insertable chips (shared across the order emails).
const PLACEHOLDERS = [
  'customer_name', 'customer_email', 'order_number', 'order_total', 'order_subtotal',
  'order_shipping', 'order_tax', 'order_status', 'order_date', 'order_items',
  'shipping_address', 'payment_method', 'payment_line', 'site_name', 'support_email',
];

// Sample data for the live preview — mirrors the backend's sampleVars().
const SAMPLE: Record<string, string> = {
  site_name: 'DD Accessories',
  support_email: 'support@ddaccessories.com',
  customer_name: 'Asha Verma',
  customer_email: 'asha@example.com',
  order_number: 'DD-SAMPLE-123456',
  order_status: 'paid',
  order_date: new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }),
  order_subtotal: '₹1,997.00',
  order_shipping: 'Free',
  order_tax: '₹359.46',
  order_total: '₹2,356.46',
  shipping_address: 'Asha Verma, 12 MG Road, Pune, Maharashtra, 411001, India',
  payment_method: 'Online (Razorpay)',
  payment_line: 'It has been paid online. Total: ₹2,356.46.',
  order_items:
    '<table style="border-collapse:collapse;width:100%;max-width:520px;margin:12px 0;font-size:14px">' +
    '<thead><tr><th style="padding:6px 10px;text-align:left;border-bottom:2px solid #ddd">Item</th>' +
    '<th style="padding:6px 10px;text-align:center;border-bottom:2px solid #ddd">Qty</th>' +
    '<th style="padding:6px 10px;text-align:right;border-bottom:2px solid #ddd">Total</th></tr></thead><tbody>' +
    '<tr><td style="padding:6px 10px;border-bottom:1px solid #eee">Aviator Sunglasses</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:center">×1</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">₹1,299.00</td></tr>' +
    '<tr><td style="padding:6px 10px;border-bottom:1px solid #eee">Fast Charging Cable</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:center">×2</td><td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right">₹698.00</td></tr>' +
    '</tbody></table>',
};

function fillPreview(str: string): string {
  return String(str || '').replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (k in SAMPLE ? SAMPLE[k] : ''));
}

function EmailTemplatesTab({ data, setField }: { data: any; setField: (c: string, k: string, v: any) => void }) {
  const [activeKey, setActiveKey] = useState(TEMPLATE_META[0].key);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [testTo, setTestTo] = useState('');
  const [testMsg, setTestMsg] = useState<string | null>(null);
  // Last-focused editable field, so placeholder chips insert at the cursor.
  const focused = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  const tpl = data?.[activeKey] || { enabled: true, subject: '', body: '' };
  const set = (patch: any) => setField('email_templates', activeKey, { ...tpl, ...patch });

  const insert = (token: string) => {
    const el = focused.current;
    const text = `{{${token}}}`;
    if (!el) {
      set({ body: (tpl.body || '') + text });
      return;
    }
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const next = el.value.slice(0, start) + text + el.value.slice(end);
    if (el.name === 'subject') set({ subject: next });
    else set({ body: next });
    // restore caret after React re-render
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + text.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const payload: any = {};
      TEMPLATE_META.forEach((t) => (payload[t.key] = data[t.key]));
      await api.put('/settings/email_templates', payload);
      setMsg('Saved');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setTestMsg(null);
    try {
      await api.post('/settings/email-templates/test', { key: activeKey, to: testTo });
      setTestMsg(`Test sent to ${testTo}`);
    } catch (e) {
      setTestMsg(e instanceof Error ? e.message : 'Failed — is SMTP configured?');
    }
  };

  const meta = TEMPLATE_META.find((t) => t.key === activeKey)!;

  return (
    <div className="card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Email Templates</h2>
          <p className="text-sm text-ink-soft">Edit the transactional emails and preview them with sample data.</p>
        </div>
        {msg && <span className="text-sm text-brand-700">{msg}</span>}
      </div>

      {/* Template chooser */}
      <div className="mb-5 flex flex-wrap gap-2">
        {TEMPLATE_META.map((t) => {
          const on = data?.[t.key]?.enabled !== false;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => { setActiveKey(t.key); setTestMsg(null); }}
              className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                activeKey === t.key ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <span className="block font-medium">{t.label}</span>
              <span className="block text-xs text-ink-soft">→ {t.to} {on ? '' : '· off'}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editor */}
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={tpl.enabled !== false} onChange={(e) => set({ enabled: e.target.checked })} />
            Send this email
          </label>
          <p className="text-xs text-ink-soft">{meta.hint}</p>

          <div>
            <label className="label">Subject</label>
            <input
              name="subject"
              className="input"
              value={tpl.subject ?? ''}
              onFocus={(e) => (focused.current = e.currentTarget)}
              onChange={(e) => set({ subject: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Body (HTML)</label>
            <textarea
              name="body"
              className="input font-mono text-xs"
              rows={12}
              spellCheck={false}
              value={tpl.body ?? ''}
              onFocus={(e) => (focused.current = e.currentTarget)}
              onChange={(e) => set({ body: e.target.value })}
            />
          </div>

          <div>
            <p className="mb-1 text-xs font-semibold text-ink-soft">Insert placeholder</p>
            <div className="flex flex-wrap gap-1.5">
              {PLACEHOLDERS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => insert(p)}
                  className="rounded-md bg-gray-100 px-2 py-1 font-mono text-xs text-ink-soft hover:bg-brand-100 hover:text-brand-700"
                >
                  {`{{${p}}}`}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-gray-50 p-3">
            <p className="mb-2 text-sm font-medium">Send a test of this email</p>
            <div className="flex flex-wrap gap-2">
              <input className="input flex-1" placeholder="you@example.com" value={testTo} onChange={(e) => setTestTo(e.target.value)} />
              <button type="button" onClick={sendTest} disabled={!testTo} className="btn-outline">Send test</button>
            </div>
            {testMsg && <p className="mt-2 text-sm text-brand-700">{testMsg}</p>}
            <p className="mt-2 text-xs text-ink-soft">Rendered with sample data. Requires SMTP configured in the SMTP / Email tab.</p>
          </div>
        </div>

        {/* Preview */}
        <div>
          <p className="mb-2 text-xs font-semibold text-ink-soft">Preview (sample data)</p>
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <div className="border-b border-gray-200 bg-gray-50 px-4 py-2 text-sm">
              <span className="text-ink-soft">Subject: </span>
              <span className="font-medium">{fillPreview(tpl.subject) || <em className="text-ink-soft">(empty)</em>}</span>
            </div>
            <div
              className="max-h-[520px] overflow-auto bg-white p-4 text-sm leading-relaxed [&_p]:my-2"
              dangerouslySetInnerHTML={{ __html: fillPreview(tpl.body) }}
            />
          </div>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save all templates'}
        </button>
      </div>
    </div>
  );
}

function SeoTab({ data, set }: any) {
  return (
    <SettingsForm
      title="SEO & Meta"
      category="seo"
      buildPayload={() => ({
        meta_title: data.meta_title,
        meta_description: data.meta_description,
        meta_keywords: data.meta_keywords,
        og_image: data.og_image,
        twitter_handle: data.twitter_handle,
        google_analytics_id: data.google_analytics_id,
        robots_index: data.robots_index,
        head_scripts: data.head_scripts,
        body_start_scripts: data.body_start_scripts,
        body_end_scripts: data.body_end_scripts,
      })}
    >
      <Text label="Default meta title" value={data.meta_title} onChange={(v: string) => set('meta_title', v)} />
      <Textarea label="Default meta description" value={data.meta_description} onChange={(v: string) => set('meta_description', v)} />
      <Text label="Meta keywords" value={data.meta_keywords} onChange={(v: string) => set('meta_keywords', v)} hint="Comma-separated" />
      <ImageField label="Open Graph / social share image" value={data.og_image} onChange={(v: string) => set('og_image', v)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="Twitter handle" value={data.twitter_handle} onChange={(v: string) => set('twitter_handle', v)} placeholder="@brand" />
        <Text label="Google Analytics ID" value={data.google_analytics_id} onChange={(v: string) => set('google_analytics_id', v)} placeholder="G-XXXXXXX" hint="Auto-injects the gtag.js snippet." />
      </div>
      <Toggle label="Allow search engines to index the site" value={data.robots_index} onChange={(v: boolean) => set('robots_index', v)} />

      <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-semibold">Custom code injection</p>
        <p className="mb-3 text-xs text-ink-soft">
          Paste raw HTML/JS (meta tags, verification tags, analytics, pixels). Applied on every page. Scripts run.
        </p>
        <div className="space-y-4">
          <CodeArea label="Head code (injected into <head>)" value={data.head_scripts} onChange={(v: string) => set('head_scripts', v)} placeholder="<!-- e.g. <meta name='google-site-verification' ...> or a pixel -->" />
          <CodeArea label="Body start code (after <body>)" value={data.body_start_scripts} onChange={(v: string) => set('body_start_scripts', v)} placeholder="<!-- e.g. GTM noscript iframe -->" />
          <CodeArea label="Body end code (before </body>)" value={data.body_end_scripts} onChange={(v: string) => set('body_end_scripts', v)} placeholder="<!-- e.g. chat widget / deferred scripts -->" />
        </div>
      </div>
    </SettingsForm>
  );
}

function NotificationsTab({ data, set }: any) {
  return (
    <SettingsForm
      title="Notifications"
      category="notifications"
      buildPayload={() => ({
        notify_order_placed: data.notify_order_placed,
        notify_order_shipped: data.notify_order_shipped,
        notify_low_stock: data.notify_low_stock,
        low_stock_threshold: data.low_stock_threshold,
        admin_notification_email: data.admin_notification_email,
      })}
    >
      <Toggle label="Email customer on order confirmation" value={data.notify_order_placed} onChange={(v: boolean) => set('notify_order_placed', v)} />
      <Toggle label="Email customer when order ships" value={data.notify_order_shipped} onChange={(v: boolean) => set('notify_order_shipped', v)} />
      <Toggle label="Low-stock alerts" value={data.notify_low_stock} onChange={(v: boolean) => set('notify_low_stock', v)} />
      <NumberField label="Low-stock threshold" value={data.low_stock_threshold} onChange={(v: number) => set('low_stock_threshold', v)} suffix="units" />
      <Text label="Admin notification email" value={data.admin_notification_email} onChange={(v: string) => set('admin_notification_email', v)} hint="Where admin alerts are sent." />
    </SettingsForm>
  );
}

function TelegramTab({ data, set }: any) {
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const sendTest = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      await api.post('/telegram/test');
      setTestMsg('Test message sent — check your Telegram chat.');
    } catch (e) {
      setTestMsg(e instanceof Error ? e.message : 'Failed to send.');
    } finally {
      setTesting(false);
    }
  };
  return (
    <SettingsForm
      title="Telegram Bot"
      category="telegram"
      buildPayload={() => {
        const p: any = {
          enabled: data.enabled,
          chat_id: data.chat_id,
          notify_contact: data.notify_contact,
          notify_orders: data.notify_orders,
          notify_visits: data.notify_visits,
        };
        if (data.bot_token) p.bot_token = data.bot_token; // only send if changed
        return p;
      }}
    >
      <p className="text-sm text-ink-soft">
        Get instant alerts in Telegram. Create a bot with{' '}
        <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
          @BotFather
        </a>{' '}
        to get a token, then send your bot a message and use a bot like{' '}
        <a href="https://t.me/userinfobot" target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
          @userinfobot
        </a>{' '}
        to find your chat ID.
      </p>

      <Toggle
        label="Enable Telegram notifications"
        hint="Master switch for all the alerts below."
        value={data.enabled}
        onChange={(v: boolean) => set('enabled', v)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text
          label="Bot token"
          type="password"
          value={data.bot_token}
          onChange={(v: string) => set('bot_token', v)}
          placeholder={data.bot_token_set ? '•••••• (unchanged)' : '123456:ABC-DEF...'}
          hint={data.bot_token_set ? 'Leave blank to keep the current token.' : 'From @BotFather.'}
        />
        <Text label="Chat ID" value={data.chat_id} onChange={(v: string) => set('chat_id', v)} placeholder="e.g. 123456789 or -1001234567890" />
      </div>

      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="mb-2 text-sm font-semibold">Send a notification when…</p>
        <div className="space-y-3">
          <Toggle label="A contact-form message is submitted" value={data.notify_contact} onChange={(v: boolean) => set('notify_contact', v)} />
          <Toggle label="An order is placed, paid or shipped" value={data.notify_orders} onChange={(v: boolean) => set('notify_orders', v)} />
          <Toggle
            label="Someone visits the storefront"
            hint="Includes IP and country/city. Can be noisy on busy sites."
            value={data.notify_visits}
            onChange={(v: boolean) => set('notify_visits', v)}
          />
        </div>
      </div>

      <div className="rounded-lg bg-gray-50 p-4">
        <p className="mb-2 text-sm font-medium">Test the connection</p>
        <button type="button" onClick={sendTest} disabled={testing} className="btn-outline">
          {testing ? 'Sending…' : 'Send test message'}
        </button>
        {testMsg && <p className="mt-2 text-sm text-brand-700">{testMsg}</p>}
        <p className="mt-2 text-xs text-ink-soft">Save your token and chat ID first.</p>
      </div>
    </SettingsForm>
  );
}

function ApplicationTab({ data, set }: any) {
  const badges: { title: string; hint: string; enabled: boolean }[] = Array.isArray(data.product_badges)
    ? data.product_badges
    : [];
  const setBadges = (next: typeof badges) => set('product_badges', next);
  const updateBadge = (i: number, patch: Partial<(typeof badges)[number]>) =>
    setBadges(badges.map((b, idx) => (idx === i ? { ...b, ...patch } : b)));

  return (
    <SettingsForm
      title="Application"
      category="application"
      buildPayload={() => ({
        items_per_page: data.items_per_page,
        enable_reviews: data.enable_reviews,
        enable_wishlist: data.enable_wishlist,
        shipping_fee: data.shipping_fee,
        free_shipping_threshold: data.free_shipping_threshold,
        tax_rate: data.tax_rate,
        product_badges: badges,
      })}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <NumberField label="Products per page" value={data.items_per_page} onChange={(v: number) => set('items_per_page', v)} />
        <NumberField label="Shipping fee" value={data.shipping_fee} onChange={(v: number) => set('shipping_fee', v)} suffix="₹" />
        <NumberField label="Free shipping above" value={data.free_shipping_threshold} onChange={(v: number) => set('free_shipping_threshold', v)} suffix="₹" />
      </div>
      <NumberField label="Tax rate" value={data.tax_rate} onChange={(v: number) => set('tax_rate', v)} suffix="% GST" hint="Applied to the order subtotal at checkout." />
      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle label="Enable product reviews" value={data.enable_reviews} onChange={(v: boolean) => set('enable_reviews', v)} />
        <Toggle label="Enable wishlist" value={data.enable_wishlist} onChange={(v: boolean) => set('enable_wishlist', v)} />
      </div>

      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-semibold">Product page trust badges</p>
        <p className="mb-3 text-xs text-ink-soft">
          The reassurance badges shown under the Add to cart button on every product page.
        </p>
        <div className="space-y-2">
          {badges.map((b, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-2">
              <input
                className="input flex-1"
                placeholder="Title (e.g. Free shipping)"
                value={b.title ?? ''}
                onChange={(e) => updateBadge(i, { title: e.target.value })}
              />
              <input
                className="input flex-1"
                placeholder="Subtitle (e.g. On orders over ₹999)"
                value={b.hint ?? ''}
                onChange={(e) => updateBadge(i, { hint: e.target.value })}
              />
              <button
                type="button"
                onClick={() => updateBadge(i, { enabled: !b.enabled })}
                className={`shrink-0 rounded-lg px-2.5 py-2 text-xs font-medium ${
                  b.enabled ? 'bg-brand-100 text-brand-700' : 'bg-gray-200 text-gray-500'
                }`}
                aria-pressed={b.enabled}
              >
                {b.enabled ? 'Shown' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => setBadges(badges.filter((_, idx) => idx !== i))}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500"
                aria-label="Remove badge"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setBadges([...badges, { title: '', hint: '', enabled: true }])}
          className="mt-2 text-sm font-medium text-brand-700 hover:underline"
        >
          + Add badge
        </button>
      </div>

      <p className="text-xs text-ink-soft">Payment methods and gateway keys are managed in the Payments tab.</p>
    </SettingsForm>
  );
}

function PaymentsTab({ data, set }: any) {
  return (
    <SettingsForm
      title="Payments"
      category="payments"
      buildPayload={() => {
        const p: any = {
          razorpay_enabled: data.razorpay_enabled,
          cod_enabled: data.cod_enabled,
          razorpay_key_id: data.razorpay_key_id,
        };
        // Only send secrets when the admin typed a new value.
        if (data.razorpay_key_secret) p.razorpay_key_secret = data.razorpay_key_secret;
        if (data.razorpay_webhook_secret) p.razorpay_webhook_secret = data.razorpay_webhook_secret;
        return p;
      }}
    >
      <div>
        <p className="mb-1 text-sm font-semibold">Payment methods</p>
        <p className="mb-3 text-xs text-ink-soft">Turn each checkout method on or off. At least one should stay active.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <ActiveRadio
            label="Razorpay (online)"
            hint="UPI, cards, netbanking."
            value={data.razorpay_enabled !== false}
            onChange={(v: boolean) => set('razorpay_enabled', v)}
          />
          <ActiveRadio
            label="Cash on Delivery (COD)"
            hint="Pay in cash on delivery."
            value={Boolean(data.cod_enabled)}
            onChange={(v: boolean) => set('cod_enabled', v)}
          />
        </div>
      </div>

      <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-semibold">Razorpay API keys</p>
        <p className="mb-3 text-xs text-ink-soft">
          From your Razorpay Dashboard → Settings → API Keys. Leave blank to use server environment variables.
          When keys are missing, online checkout runs in demo (mock) mode.
        </p>
        <div className="space-y-4">
          <Text
            label="Key ID"
            value={data.razorpay_key_id}
            onChange={(v: string) => set('razorpay_key_id', v)}
            placeholder="rzp_test_xxxxxxxxxxxxx"
          />
          <Text
            label="Key Secret"
            type="password"
            value={data.razorpay_key_secret}
            onChange={(v: string) => set('razorpay_key_secret', v)}
            placeholder={data.razorpay_key_secret_set ? '•••••• (unchanged)' : ''}
            hint={data.razorpay_key_secret_set ? 'Leave blank to keep the current secret.' : undefined}
          />
          <Text
            label="Webhook Secret"
            type="password"
            value={data.razorpay_webhook_secret}
            onChange={(v: string) => set('razorpay_webhook_secret', v)}
            placeholder={data.razorpay_webhook_secret_set ? '•••••• (unchanged)' : ''}
            hint={
              data.razorpay_webhook_secret_set
                ? 'Leave blank to keep the current secret.'
                : 'Used to verify Razorpay webhook calls.'
            }
          />
        </div>
      </div>
    </SettingsForm>
  );
}

function SessionsTab() {
  const [sessions, setSessions] = useState<any[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(() => {
    api.get<{ sessions: any[] }>('/settings/sessions/list').then((d) => setSessions(d.sessions)).catch(() => setSessions([]));
  }, []);
  useEffect(() => load(), [load]);

  const revoke = async (id: string) => {
    await api.del(`/settings/sessions/${id}`);
    load();
  };
  const revokeAll = async () => {
    const r = await api.post<{ message: string }>('/settings/sessions/revoke-all');
    setMsg(r.message);
    load();
  };

  return (
    <div className="card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Active sessions</h2>
          <p className="text-sm text-ink-soft">Devices currently signed in to your account.</p>
        </div>
        <button onClick={revokeAll} className="btn-outline">Sign out other sessions</button>
      </div>
      {msg && <p className="mb-3 text-sm text-brand-700">{msg}</p>}
      {sessions === null ? (
        <p className="text-ink-soft">Loading…</p>
      ) : sessions.length === 0 ? (
        <p className="text-ink-soft">No active sessions.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {s.user_agent || 'Unknown device'}
                  {s.current && <span className="badge ml-2 bg-green-100 text-green-700">This device</span>}
                </p>
                <p className="text-xs text-ink-soft">
                  IP {s.ip || '—'} · started {formatDate(s.created_at)}
                </p>
              </div>
              {!s.current && (
                <button onClick={() => revoke(s.id)} className="text-sm text-red-600 hover:underline">
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
