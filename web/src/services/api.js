import { getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const DEFAULT_API_BASE_URL = 'http://localhost:8080';

const DEFAULT_ERROR_MESSAGES = {
  400: 'Invalid request. Please check your input and try again.',
  401: 'Your session is missing or expired. Please sign in again.',
  404: 'The requested resource could not be found.',
  409: 'This request conflicts with an existing record.',
};

let customTokenProvider = null;
let unauthorizedHandler = null;

/**
 * Structured error thrown by the API client when a request fails or returns a non-2xx response.
 */
export class ApiError extends Error {
  constructor({ status, error, message, fieldErrors = null, timestamp = null }) {
    super(message || DEFAULT_ERROR_MESSAGES[status] || 'An unexpected API error occurred.');
    this.name = 'ApiError';
    this.status = status;
    this.error = error || null;
    this.fieldErrors = fieldErrors;
    this.timestamp = timestamp;
  }
}

// Read API base URL from Vite env (default localhost) and trim trailing slashes
export function getApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL;
  const base = configured && configured.trim() ? configured.trim() : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, '');
}

/**
 * Optional hook for auth context or tests to override how ID tokens are retrieved.
 */
export function setAuthTokenProvider(provider) {
  customTokenProvider = provider;
}

/**
 * Optional hook invoked whenever the backend responds with 401 Unauthorized.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

// Resolve Firebase ID token: explicit arg -> custom provider -> signed-in user
async function resolveIdToken(explicitToken) {
  if (explicitToken) {
    return explicitToken;
  }
  if (typeof customTokenProvider === 'function') {
    return customTokenProvider();
  }
  if (getApps().length > 0) {
    const currentUser = getAuth().currentUser;
    if (currentUser) {
      return currentUser.getIdToken();
    }
  }
  return null;
}

// Safely parse JSON response; return null for empty or non-JSON bodies
async function parseJsonSafely(response) {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Performs an HTTP request against the configured backend API, attaches the
 * Firebase ID token if available, and normalizes 400/401/404/409 JSON errors.
 */
export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, token, signal } = options;
  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;

  const requestHeaders = new Headers(headers);
  // Default to JSON Content-Type when sending a request body
  if (body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  // Attach Firebase Bearer token if available
  const idToken = await resolveIdToken(token);
  if (idToken) {
    requestHeaders.set('Authorization', `Bearer ${idToken}`);
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    // Re-throw request cancellations as-is; wrap network failures in ApiError
    if (err?.name === 'AbortError') {
      throw err;
    }
    console.error(`[API] ${method} ${path} failed: network error`, err);
    throw new ApiError({
      status: 0,
      error: 'Network Error',
      message: 'Unable to reach the server. Please check your connection and try again.',
    });
  }

  const payload = await parseJsonSafely(response);

  if (!response.ok) {
    const apiError = new ApiError({
      status: payload?.status ?? response.status,
      error: payload?.error ?? response.statusText,
      message: payload?.message || DEFAULT_ERROR_MESSAGES[response.status] || response.statusText,
      fieldErrors: payload?.fieldErrors ?? null,
      timestamp: payload?.timestamp ?? null,
    });

    console.warn(`[API] ${method} ${path} failed (${apiError.status}): ${apiError.message}`);

    // Notify global 401 listener (e.g., session timeout handler) before throwing
    if (response.status === 401 && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler(apiError);
    }

    throw apiError;
  }

  console.debug(`[API] ${method} ${path} -> ${response.status}`);
  return payload;
}

// Fetch employees with optional name search and department filter query params
export function getEmployees({ name, departmentId } = {}, options = {}) {
  const params = new URLSearchParams();
  if (name && name.trim()) {
    params.set('name', name.trim());
  }
  if (departmentId !== undefined && departmentId !== null && String(departmentId).trim() !== '') {
    params.set('departmentId', String(departmentId).trim());
  }
  const query = params.toString();
  return apiRequest(query ? `/employees?${query}` : '/employees', options);
}

// Fetch a single employee profile by ID
export function getEmployeeById(employeeId, options = {}) {
  return apiRequest(`/employees/${employeeId}`, options);
}

// Department / job-title change history for one employee, newest first
export function getEmployeeChanges(employeeId, options = {}) {
  return apiRequest(`/employees/${employeeId}/changes`, options);
}

// Create a new employee record
export function createEmployee(employeeData, options = {}) {
  return apiRequest('/employees', {
    ...options,
    method: 'POST',
    body: employeeData,
  });
}

// Update an existing employee record
export function updateEmployee(employeeId, employeeData, options = {}) {
  return apiRequest(`/employees/${employeeId}`, {
    ...options,
    method: 'PUT',
    body: employeeData,
  });
}

// Permanently delete an employee record (204 No Content on success)
export function deleteEmployee(employeeId, options = {}) {
  return apiRequest(`/employees/${employeeId}`, {
    ...options,
    method: 'DELETE',
  });
}

// Fetch all company departments for filters and dropdowns
export function getDepartments(options = {}) {
  return apiRequest('/departments', options);
}
