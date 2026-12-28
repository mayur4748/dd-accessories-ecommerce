'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

export function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [feedback, setFeedback] = useState<string | null>(null);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    setFeedback(null);
    try {
      const res = await api.post<{ message: string }>('/contact', form, { auth: false });
      setStatus('sent');
      setFeedback(res.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setStatus('error');
      setFeedback(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  };

  if (status === 'sent') {
    return (
      <div className="card p-8 text-center">
        <p className="text-4xl">✅</p>
        <h3 className="mt-3 text-lg font-bold">Message sent</h3>
        <p className="mt-1 text-ink-soft">{feedback}</p>
        <button onClick={() => setStatus('idle')} className="btn-outline mt-6">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6">
      {status === 'error' && feedback && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{feedback}</div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Name</label>
          <input className="input" required value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" className="input" required value={form.email} onChange={set('email')} />
        </div>
      </div>
      <div>
        <label className="label">Subject</label>
        <input className="input" value={form.subject} onChange={set('subject')} />
      </div>
      <div>
        <label className="label">Message</label>
        <textarea className="input" rows={5} required value={form.message} onChange={set('message')} />
      </div>
      <button type="submit" disabled={status === 'sending'} className="btn-primary w-full">
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
