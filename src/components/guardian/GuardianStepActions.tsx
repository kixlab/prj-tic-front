import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export default function GuardianStepActions({ previous, children }: { previous: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <Link to={previous} className="flex min-h-11 shrink-0 items-center rounded-xl border border-gray-300 px-6 text-xs font-bold hover:bg-gray-100">
        이전
      </Link>
      {children}
    </div>
  );
}
