import { Suspense, type ReactNode } from 'react';
import LoadingSpinner from '../components/LoadingSpinner/LoadingSpinner';

/** Shared Suspense boundary with centered spinner for lazy-loaded routes. */
export function RouteSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-app-bg">
          <LoadingSpinner />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
