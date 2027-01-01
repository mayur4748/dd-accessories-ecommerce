'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * A lightweight client-side "number captcha": the user must solve a simple
 * addition challenge before the form can be submitted. It's a basic bot
 * deterrent at the UI level (not a replacement for server-side protection).
 *
 * Calls `onValidChange(true)` when the typed answer matches the sum.
 */
export function NumberCaptcha({
  onValidChange,
  className = '',
}: {
  onValidChange: (valid: boolean) => void;
  className?: string;
}) {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [value, setValue] = useState('');

  const regenerate = useCallback(() => {
    setA(Math.floor(Math.random() * 9) + 1); // 1–9
    setB(Math.floor(Math.random() * 9) + 1); // 1–9
    setValue('');
    onValidChange(false);
  }, [onValidChange]);

  // Generate the first challenge on mount.
  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const solved = value !== '' && Number(value) === a + b;

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value.replace(/[^0-9]/g, '').slice(0, 3);
    setValue(v);
    onValidChange(v !== '' && Number(v) === a + b);
  };

  return (
    <div className={className}>
      <label className="label" htmlFor="captcha">
        Verification - what is the answer?
      </label>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="select-none rounded-lg bg-gray-100 px-4 py-2.5 font-mono text-base font-semibold tracking-widest text-ink"
        >
          {a} + {b} =
        </span>
        <input
          id="captcha"
          inputMode="numeric"
          autoComplete="off"
          required
          aria-label={`What is ${a} plus ${b}?`}
          className={`input flex-1 ${
            value !== '' ? (solved ? 'border-green-500 focus:ring-green-200' : 'border-red-400 focus:ring-red-200') : ''
          }`}
          value={value}
          onChange={onChange}
          placeholder="Answer"
        />
        <button
          type="button"
          onClick={regenerate}
          aria-label="Get a new question"
          title="Get a new question"
          className="btn-ghost shrink-0 px-2.5"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
            <path d="M21 3v5h-5" />
            <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
            <path d="M3 21v-5h5" />
          </svg>
        </button>
      </div>
      {value !== '' && !solved && (
        <p className="mt-1 text-xs text-red-600">Incorrect answer - please try again.</p>
      )}
    </div>
  );
}
