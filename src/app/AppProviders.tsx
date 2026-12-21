import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { NativeAndroidRuntime } from '../components/NativeAndroidRuntime';
import { AuthProvider } from '../features/auth/AuthContext';
import { ApiClientError } from '../services/apiClient';

const NON_RETRYABLE_STATUS_CODES = new Set([400, 401, 403, 404, 409, 422, 429, 502, 503, 504]);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (
          error instanceof ApiClientError &&
          NON_RETRYABLE_STATUS_CODES.has(error.statusCode)
        ) {
          return false;
        }
        return failureCount < 1;
      },
      staleTime: 25_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          {children}
          <NativeAndroidRuntime />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
