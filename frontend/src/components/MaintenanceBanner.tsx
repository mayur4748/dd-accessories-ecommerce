'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

// Shows a dismissible banner on the storefront when maintenance mode is enabled
// in admin settings. Purely informational - it does not block the site.
export function MaintenanceBanner() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ settings: any }>('/settings/public', { auth: false })
      .then((d) => {
        const g = d.settings?.general;
        if (g?.maintenance_mode) setMessage(g.maintenance_message || 'Scheduled maintenance in progress.');
      })
      .catch(() => {});
  }, []);

  if (!message) return null;

  return (
    <div className="bg-amber-500 px-4 py-2 text-center text-sm font-medium text-amber-950">
      🛠️ {message}
    </div>
  );
}
