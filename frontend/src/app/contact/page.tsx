import type { Metadata } from 'next';
import { ContactForm } from '@/components/ContactForm';
import { PageHeader } from '@/components/PageHeader';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with the DD Accessories team. We usually respond within one business day.',
};

const INFO = [
  { icon: '✉️', label: 'Email', value: 'support@ddaccessories.com' },
  { icon: '📞', label: 'Phone', value: '+91 90000 00000' },
  { icon: '📍', label: 'Address', value: 'DD Accessories, Pune, Maharashtra, India' },
  { icon: '🕑', label: 'Hours', value: 'Mon–Sat, 10:00 AM – 7:00 PM IST' },
];

export default function ContactPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        title="Contact Us"
        subtitle="Questions about an order, a product, or anything else? Send us a message and we'll get back to you shortly."
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        {/* Info */}
        <div className="space-y-4">
          {INFO.map((item) => (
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
