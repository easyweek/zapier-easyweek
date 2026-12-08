'use strict';

const addBearer = (request, z, bundle) => {
  if (bundle.authData && bundle.authData.access_token) {
    request.headers.Authorization = `Bearer ${bundle.authData.access_token}`;
  }
  request.headers.Accept = 'application/json';
  return request;
};

const sentences = (data) => {
  if (!data || typeof data !== 'object') {
    return '';
  }
  const fieldErrors = data.errors && typeof data.errors === 'object' ? Object.values(data.errors).flat() : [];
  return [data.message, data.error_description, ...fieldErrors].filter(Boolean).join(' ');
};

// Answers of the API that only a new sign-in fixes (no workspace chosen, scope gone, account left the workspace).
const RECONNECT = /MCP scope|not bound to a workspace|workspace does not match|another workspace|another project|third-party/i;

// API v3 answers errors as sentences; they become the message the Zap history shows.
const handleErrors = (response, z) => {
  if (response.status < 400) {
    return response;
  }
  let body = null;
  let message;
  try {
    body = JSON.parse(response.content);
    message = sentences(body);
  } catch (error) {
    // A non-JSON error page (proxy, maintenance) still reaches the user, cut to a readable length.
    message = `EasyWeek answered with HTTP ${response.status}: ${String(response.content).slice(0, 200)}`;
  }
  // A refresh token that useruid no longer honours: the connection is over until the person signs in again.
  if (response.request.url === process.env.USERUID_TOKEN_URL && body && body.error === 'invalid_grant') {
    throw new z.errors.ExpiredAuthError(`The EasyWeek sign-in has ended (${message}). Reconnect your EasyWeek account.`);
  }
  if (response.status === 401) {
    throw new z.errors.RefreshAuthError('The EasyWeek access token has expired.');
  }
  if (!message) {
    message = `EasyWeek answered with HTTP ${response.status}.`;
  }
  if (response.status === 403 && RECONNECT.test(message)) {
    throw new z.errors.Error(
      `Reconnect your EasyWeek account and choose the workspace on the consent screen. EasyWeek said: ${message}`,
      'ReconnectRequired',
      403,
    );
  }
  throw new z.errors.Error(message, `HTTP${response.status}`, response.status);
};

module.exports = { addBearer, handleErrors };
