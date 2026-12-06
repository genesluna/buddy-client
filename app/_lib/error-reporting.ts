interface ErrorContext {
  /** Component or page where the error occurred */
  source: string;
  /** Error digest from Next.js (unique error identifier) */
  digest?: string;
  /** Additional context data */
  [key: string]: unknown;
}

const isDevelopment = process.env.NODE_ENV === 'development';

export function reportError(error: Error, context: ErrorContext): void {
  if (isDevelopment) {
    console.error(`[${context.source}]`, error.message, { error, context });
    return;
  }

  // For now, suppress console output in production to avoid exposing sensitive data
  // Errors are still captured by Next.js error boundaries
}
