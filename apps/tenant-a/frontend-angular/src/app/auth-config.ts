import { Configuration } from '@azure/msal-browser';
import { environment } from '../environments/environment';

export const msalConfig: Configuration = {
  auth: {
    clientId: environment.auth.clientId,
    authority: `https://login.microsoftonline.com/${environment.auth.tenantId}`,
    redirectUri: environment.auth.redirectUri
  },
  cache: {
    cacheLocation: 'sessionStorage'
  }
};

export const apiConfig = {
  app2Scopes: [environment.api.app2Scope],
  app4Scopes: [environment.api.app4Scope],
  app2RecordsUrl: environment.api.app2RecordsUrl,
  app2ProxyUrl: environment.api.app2ProxyUrl,
  app4RecordsUrl: environment.api.app4RecordsUrl
};
