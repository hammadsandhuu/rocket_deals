// AdsenseWithBoundary.tsx
import React from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { AdsenseComponent } from './adsense-component';
import { AdsenseFallback } from './adsense-fallback';

export function AdsenseWithBoundary() {
  return (
    <ErrorBoundary FallbackComponent={AdsenseFallback}>
      <AdsenseComponent />
    </ErrorBoundary>
  );
}
