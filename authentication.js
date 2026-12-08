'use strict';

const { host } = require('./lib/api');

// servers keeps the 1.x triggers working on migrated connections; mcp:business opens the business API v3.
const SCOPE = 'servers mcp:business';

const clientCredentials = () => {
  const { CLIENT_ID, CLIENT_SECRET } = process.env;
  if (!CLIENT_ID || !CLIENT_SECRET) {
    throw new Error('CLIENT_ID and CLIENT_SECRET are not set for this integration version.');
  }
  return { client_id: CLIENT_ID, client_secret: CLIENT_SECRET };
};

const tokenRequest = async (z, body) => {
  const response = await z.request({
    method: 'POST',
    url: `${host()}/api/ext/oauth/token`,
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: { ...clientCredentials(), ...body },
  });
  return {
    access_token: response.data.access_token,
    refresh_token: response.data.refresh_token,
  };
};

module.exports = {
  type: 'oauth2',
  oauth2Config: {
    authorizeUrl: (z, bundle) => {
      const params = new URLSearchParams({
        client_id: clientCredentials().client_id,
        redirect_uri: bundle.inputData.redirect_uri,
        response_type: 'code',
        scope: SCOPE,
        state: bundle.inputData.state,
      });
      // The panel page asks the user to sign in and approve, then calls /api/ext/oauth/authorize itself.
      return `${host()}/oauth/authorize?${params.toString()}`;
    },
    getAccessToken: (z, bundle) =>
      tokenRequest(z, {
        grant_type: 'authorization_code',
        code: bundle.inputData.code,
        redirect_uri: bundle.inputData.redirect_uri,
      }),
    refreshAccessToken: (z, bundle) =>
      tokenRequest(z, {
        // No scope here: a refresh keeps the granted scopes, and a wider one would fail for 1.x connections.
        grant_type: 'refresh_token',
        refresh_token: bundle.authData.refresh_token,
      }),
    autoRefresh: true,
    scope: SCOPE,
  },
  // The 1.x endpoint: connections made before 2.0 pass this test too.
  test: async (z) => {
    const response = await z.request({ url: `${host()}/api/ext/services/zapier/me` });
    if (!response.data || !response.data.data) {
      throw new Error('EasyWeek answered the connection test without the account.');
    }
    return response.data.data;
  },
  connectionLabel: '{{bundle.inputData.name}} @ EasyWeek',
};
