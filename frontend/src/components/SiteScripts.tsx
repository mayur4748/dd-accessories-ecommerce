'use client';

import { useEffect } from 'react';
import { api } from '@/lib/api';

type Target = 'head' | 'body-start' | 'body-end';

// Injects a raw HTML string into the document. <script> tags are recreated as
// real elements so they actually execute (innerHTML-inserted scripts do not).
function injectHtml(html: string, target: Target, tag: string) {
  if (!html || !html.trim()) return;
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const frag = document.createDocumentFragment();

  Array.from(tpl.content.childNodes).forEach((node) => {
    if (node.nodeType === 1 && (node as Element).tagName === 'SCRIPT') {
      const src = node as HTMLScriptElement;
      const s = document.createElement('script');
      Array.from(src.attributes).forEach((a) => s.setAttribute(a.name, a.value));
      s.textContent = src.textContent;
      s.setAttribute('data-dd-injected', tag);
      frag.appendChild(s);
    } else {
      const clone = node.cloneNode(true);
      if (clone.nodeType === 1) (clone as Element).setAttribute('data-dd-injected', tag);
      frag.appendChild(clone);
    }
  });

  if (target === 'head') document.head.appendChild(frag);
  else if (target === 'body-start') document.body.insertBefore(frag, document.body.firstChild);
  else document.body.appendChild(frag);
}

function gaSnippet(id: string): string {
  return `
<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '${id}');
</script>`;
}

// Fetches public SEO settings once and injects Google Analytics + any custom
// head/body code site-wide. Runs after hydration.
export function SiteScripts() {
  useEffect(() => {
    const w = window as unknown as { __ddScriptsInjected?: boolean };
    if (w.__ddScriptsInjected) return; // guard against double-injection
    w.__ddScriptsInjected = true;

    api
      .get<{ settings: any }>('/settings/public', { auth: false })
      .then((d) => {
        const seo = d.settings?.seo || {};
        const head = `${seo.google_analytics_id ? gaSnippet(seo.google_analytics_id) : ''}\n${seo.head_scripts || ''}`;
        injectHtml(head, 'head', 'head');
        injectHtml(seo.body_start_scripts || '', 'body-start', 'body-start');
        injectHtml(seo.body_end_scripts || '', 'body-end', 'body-end');
      })
      .catch(() => {
        w.__ddScriptsInjected = false; // allow a retry on next mount if it failed
      });
  }, []);

  return null;
}
