'use client';
import { useEffect, useState } from 'react';
export function Countdown({ expiresAt }: { expiresAt: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now === null) return <>at {new Date(expiresAt).toISOString().slice(11, 16)} UTC</>;
  const left = Math.max(0, Math.floor((expiresAt - now) / 1000));
  return <>{left ? `in ${Math.floor(left / 60)} min ${String(left % 60).padStart(2, '0')} s` : 'any moment now'}</>;
}
