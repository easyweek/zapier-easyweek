'use strict';

const { request } = require('./lib/api');

// EasyWeek sign-in runs on useruid: the person signs in on id.easyweek.app and picks the workspace Zapier acts in.
const SCOPE = 'mcp:business';

const env = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set for this integration version.`);
  }
  return value;
};

const tokenRequest = async (z, body) => {
  const response = await z.request({
    method: 'POST',
    url: env('USERUID_TOKEN_URL'),
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: { client_id: env('CLIENT_ID'), client_secret: env('CLIENT_SECRET'), ...body },
  });
  const { access_token: accessToken, refresh_token: refreshToken } = response.data;
  if (!accessToken || !refreshToken) {
    throw new Error('EasyWeek sign-in answered without an access token and a refresh token.');
  }
  return { access_token: accessToken, refresh_token: refreshToken };
};

module.exports = {
  type: 'oauth2',
  oauth2Config: {
    authorizeUrl: {
      url: '{{process.env.USERUID_AUTHORIZE_URL}}',
      params: {
        client_id: '{{process.env.CLIENT_ID}}',
        redirect_uri: '{{bundle.inputData.redirect_uri}}',
        response_type: 'code',
        scope: SCOPE,
        state: '{{bundle.inputData.state}}',
      },
    },
    getAccessToken: (z, bundle) => {
      if (!bundle.inputData.code_verifier) {
        throw new Error('The PKCE code verifier is missing from the sign-in.');
      }
      return tokenRequest(z, {
        grant_type: 'authorization_code',
        code: bundle.inputData.code,
        redirect_uri: bundle.inputData.redirect_uri,
        code_verifier: bundle.inputData.code_verifier,
      });
    },
    // useruid rotates the refresh token on every use; Zapier stores the new pair this returns.
    refreshAccessToken: (z, bundle) =>
      tokenRequest(z, { grant_type: 'refresh_token', refresh_token: bundle.authData.refresh_token }),
    scope: SCOPE,
    autoRefresh: true,
    enablePkce: true,
  },
  // The workspace the token is bound to; its name labels the connection.
  test: (z) => request(z, 'GET', '/workspace'),
  connectionLabel: '{{bundle.inputData.name}}',
};
