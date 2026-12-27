'use client';

import { useCallback, useEffect, useState } from 'react';

export function useToast() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  const show = useCallback((text: string | null) => setMessage(text), []);
  const toast = (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {message && <p className="rounded-xl bg-white px-5 py-3 font-semibold text-ink shadow-xl">{message}</p>}
    </div>
  );
  return { toast, show };
}
