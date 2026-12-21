/** Fields inspected by handlers for upstream HTTP and database failures. */
export interface RequestError extends Error {
  request?: unknown;
  error?: string;
  code?: number | string;
  statusCode?: number;
  status?: number;
  keyPattern?: Record<string, number>;
  errors?: Record<string, { message: string }>;
  response?: {
    status?: number;
    data?: {
      message?: string;
      error?: string;
      response?: { message?: string };
    };
  };
}
