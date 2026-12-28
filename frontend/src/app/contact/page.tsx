import type { Metadata } from 'next';
import { api } from '@/lib/api';
import { ContactForm } from '@/components/ContactForm';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with the DD Accessories team. We usually respond within one business day.',
};

interface PublicGeneral {
  support_email?: string;
  support_phone?: string;
  address?: string;
  business_hours?: string;
}

async function getGeneral(): Promise<PublicGeneral> {
  try {
    const data = await api.get<{ settings: { general?: PublicGeneral } }>('/settings/public', {
      auth: false,
      next: { revalidate: 60 },
    });
    return data.settings?.general || {};
  } catch {
    return {};
  }
}

export default async function ContactPage() {
  const general = await getGeneral();

  const info = [
    { icon: '✉️', label: 'Email', value: general.support_email || 'support@ddaccessories.com' },
    { icon: '📞', label: 'Phone', value: general.support_phone || '+91 90000 00000' },
    { icon: '📍', label: 'Address', value: general.address || 'DD Accessories, Pune, Maharashtra, India' },
    { icon: '🕑', label: 'Hours', value: general.business_hours || 'Mon–Sat, 10:00 AM – 7:00 PM IST' },
  ].filter((i) => i.value);

  return (
    <div className="container-page py-12">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Contact Us</h1>
        <p className="mx-auto mt-2 max-w-xl text-ink-soft">
          Questions about an order, a product, or anything else? Send us a message and we&apos;ll get back
          to you shortly.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        {/* Info */}
        <div className="space-y-4">
          {info.map((item) => (
            <div key={item.label} className="card flex items-start gap-4 p-5">
              <span className="text-2xl">{item.icon}</span>
              <div>
                <p className="text-sm font-semibold">{item.label}</p>
                <p className="text-sm text-ink-soft">{item.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Form */}
        <ContactForm />
      </div>
    </div>
  );
}
