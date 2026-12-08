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
  return [data.message, ...fieldErrors].filter(Boolean).join(' ');
};

// API v3 answers errors as sentences; they become the message the Zap history shows.
const handleErrors = (response, z) => {
  if (response.status < 400) {
    return response;
  }
  if (response.status === 401) {
    throw new z.errors.RefreshAuthError('The EasyWeek connection has expired. Reconnect your EasyWeek account.');
  }
  let message;
  try {
    message = sentences(JSON.parse(response.content));
  } catch (error) {
    // A non-JSON error page (proxy, maintenance) still reaches the user, cut to a readable length.
    message = `EasyWeek answered with HTTP ${response.status}: ${String(response.content).slice(0, 200)}`;
  }
  if (!message) {
    message = `EasyWeek answered with HTTP ${response.status}.`;
  }
  if (response.status === 403 && /MCP scope/i.test(message)) {
    throw new z.errors.Error(
      'This EasyWeek connection was made for an older version of the integration. Reconnect your EasyWeek account to use this step.',
      'ReconnectRequired',
      403,
    );
  }
  throw new z.errors.Error(message, `HTTP${response.status}`, response.status);
};

module.exports = { addBearer, handleErrors };
