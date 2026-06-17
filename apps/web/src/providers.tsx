'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { usePageTracking } from '@/hooks/usePageTracking';
import { ChatWidget } from '@/components/public/ChatWidget';
import { AuthProvider } from '@/contexts/AuthContext';

function TrackingProvider({ children }: { children: React.ReactNode }) {
  usePageTracking();
  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      })
  );
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TrackingProvider>{children}</TrackingProvider>
        <ChatWidget />
      </AuthProvider>
    </QueryClientProvider>
  );
}
