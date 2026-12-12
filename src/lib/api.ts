import { getApiBaseUrl, getAppToken } from './storage';

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: Record<string, unknown>;
  params?: Record<string, string | number>;
  timeout?: number;
};

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function sanitizeError(raw: string): string {
  // Strip HTML tags if server returned an error page
  const stripped = raw.replace(/<[^>]*>/g, '').trim();
  // Cap length
  if (stripped.length > 200) return stripped.slice(0, 200) + '…';
  // Try to parse JSON error
  try {
    const parsed = JSON.parse(raw);
    return parsed.message ?? stripped;
  } catch {
    return stripped || 'Something went wrong.';
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, params, timeout = 15000 } = options;

  const baseUrl = await getApiBaseUrl();
  const token = await getAppToken();

  let url = `${baseUrl}${path}`;

  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      searchParams.append(key, String(value));
    }
    url += `?${searchParams.toString()}`;
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Timeout via AbortController
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => 'Unknown error');
      throw new ApiError(response.status, sanitizeError(text));
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return null as T;
    }

    return response.json();
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if ((e as Error).name === 'AbortError') {
      throw new ApiError(0, 'Request timed out. Check your connection.');
    }
    throw new ApiError(0, 'Network error. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
}

async function uploadMultipart<T>(path: string, formData: FormData): Promise<T> {
  const baseUrl = await getApiBaseUrl();
  const token = await getAppToken();
  const url = `${baseUrl}${path}`;

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Accept', 'application/json');
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.timeout = 30000;

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          resolve(null as T);
        }
      } else {
        reject(new ApiError(xhr.status, sanitizeError(xhr.responseText || 'Upload failed.')));
      }
    };

    xhr.onerror = () => {
      console.error('[Upload] XHR error:', xhr.status, xhr.responseText);
      reject(new ApiError(0, 'Network error. Check your connection.'));
    };

    xhr.ontimeout = () => {
      reject(new ApiError(0, 'Upload timed out.'));
    };

    xhr.send(formData);
  });
}

export const api = {
  get: <T>(path: string, params?: Record<string, string | number>) =>
    request<T>(path, { params }),

  post: <T>(path: string, body?: Record<string, unknown>) =>
    request<T>(path, { method: 'POST', body }),

  put: <T>(path: string, body?: Record<string, unknown>) =>
    request<T>(path, { method: 'PUT', body }),

  delete: <T>(path: string) =>
    request<T>(path, { method: 'DELETE' }),

  upload: <T>(path: string, formData: FormData) =>
    uploadMultipart<T>(path, formData),
};

export { ApiError };
