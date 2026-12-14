export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
  message?: string;
}

export function extractApiErrorMessage(err: unknown, fallback = 'An unexpected error occurred'): string {
  if (!err || typeof err !== 'object') {
    return fallback;
  }
  const httpErr = err as { status?: number; error?: ApiErrorPayload; message?: string };
  if (httpErr.status === 0) {
    return 'Cannot reach the backend server. Ensure the API is running on http://localhost:3000.';
  }
  if (httpErr.error?.error?.message) {
    return httpErr.error.error.message;
  }
  if (httpErr.error?.message) {
    return httpErr.error.message;
  }
  if (httpErr.message) {
    return httpErr.message;
  }
  return fallback;
}
