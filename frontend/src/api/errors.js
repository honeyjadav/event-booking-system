/**
 * Turns an Axios error into { message, fieldErrors } using the API's standard format:
 * { error: { code, message, details: [{ field, message }] } }
 */
export function parseApiError(err) {
  const apiError = err.response?.data?.error;
  if (!apiError) {
    return { message: "Cannot reach the server. Please try again.", fieldErrors: {} };
  }
  const fieldErrors = {};
  for (const d of apiError.details || []) fieldErrors[d.field] = d.message;
  return { message: apiError.message, fieldErrors };
}