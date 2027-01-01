'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

const randomDigit = () => Math.floor(Math.random() * 9) + 1; // 1–9

export function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Simple math captcha.
  const [captcha, setCaptcha] = useState({ a: 0, b: 0 });
  const [captchaInput, setCaptchaInput] = useState('');
  // Honeypot - hidden from humans; bots tend to fill it.
  const [company, setCompany] = useState('');

  const newCaptcha = useCallback(() => {
    setCaptcha({ a: randomDigit(), b: randomDigit() });
    setCaptchaInput('');
  }, []);

  useEffect(() => {
    newCaptcha();
  }, [newCaptcha]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Client-side captcha check for instant feedback.
    if (Number(captchaInput) !== captcha.a + captcha.b) {
      setStatus('error');
      setFeedback('Captcha answer is incorrect. Please try again.');
      newCaptcha();
      return;
    }

    setStatus('sending');
    setFeedback(null);
    try {
      const res = await api.post<{ message: string }>(
        '/contact',
        {
          ...form,
          company, // honeypot (should be empty)
          captcha_a: captcha.a,
          captcha_b: captcha.b,
          captcha_answer: Number(captchaInput),
        },
        { auth: false }
      );
      setStatus('sent');
      setFeedback(res.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setStatus('error');
      setFeedback(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      newCaptcha();
    }
  };

  if (status === 'sent') {
    return (
      <div className="card p-8 text-center">
        <p className="text-4xl">✅</p>
        <h3 className="mt-3 text-lg font-bold">Message sent</h3>
        <p className="mt-1 text-ink-soft">{feedback}</p>
        <button
          onClick={() => {
            setStatus('idle');
            newCaptcha();
          }}
          className="btn-outline mt-6"
        >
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

      {/* Honeypot: visually hidden, not announced to screen readers. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Company
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </label>
      </div>

      {/* Math captcha */}
      <div>
        <label className="label">
          Spam check: what is {captcha.a} + {captcha.b}?
        </label>
        <input
          type="number"
          inputMode="numeric"
          className="input w-32"
          required
          value={captchaInput}
          onChange={(e) => setCaptchaInput(e.target.value)}
          aria-label={`What is ${captcha.a} plus ${captcha.b}?`}
        />
      </div>

      <button type="submit" disabled={status === 'sending'} className="btn-primary w-full">
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
