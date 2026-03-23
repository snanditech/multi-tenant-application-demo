#!/usr/bin/env node

import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const graphBaseUrl = 'https://graph.microsoft.com/v1.0';

function parseArgs(argv) {
  const args = {};

  for (let index = 0; index < argv.length; index += 1) {
    const item = argv[index];
    if (!item.startsWith('--')) {
      continue;
    }

    const key = item.slice(2);
    const value = argv[index + 1];
    if (!value || value.startsWith('--')) {
      args[key] = 'true';
      continue;
    }

    args[key] = value;
    index += 1;
  }

  return args;
}

function addMonths(date, months) {
  const clone = new Date(date.getTime());
  clone.setMonth(clone.getMonth() + months);
  return clone;
}

class GraphClient {
  constructor(name, token) {
    this.name = name;
    this.token = token;
  }

  async request(method, resourcePath, body = undefined) {
    const url = `${graphBaseUrl}${resourcePath}`;

    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json'
      },
      body: body ? JSON.stringify(body) : undefined
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`[${this.name}] ${method} ${resourcePath} failed: ${response.status} ${errorText}`);
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  async getOrganization() {
    const result = await this.request('GET', '/organization?$select=id,displayName');
    return result.value[0];
  }

  async findApplicationByDisplayName(displayName) {
    const escapedName = displayName.replace(/'/g, "''");
    const result = await this.request(
      'GET',
      `/applications?$filter=displayName eq '${escapedName}'&$select=id,appId,displayName,signInAudience`
    );

    return result.value?.[0] ?? null;
  }

  async ensureApplication(applicationDefinition) {
    const existing = await this.findApplicationByDisplayName(applicationDefinition.displayName);
    if (existing) {
      return { ...existing, created: false };
    }

    const created = await this.request('POST', '/applications', applicationDefinition);
    return { ...created, created: true };
  }

  async patchApplication(applicationObjectId, patchBody) {
    await this.request('PATCH', `/applications/${applicationObjectId}`, patchBody);
  }

  async getApplication(applicationObjectId) {
    return this.request('GET', `/applications/${applicationObjectId}`);
  }

  async addPassword(applicationObjectId, displayName, validityInMonths) {
    const endDate = addMonths(new Date(), validityInMonths);

    const created = await this.request('POST', `/applications/${applicationObjectId}/addPassword`, {
      passwordCredential: {
        displayName,
        endDateTime: endDate.toISOString()
      }
    });

    return created;
  }

  async findServicePrincipalByAppId(appId) {
    const result = await this.request(
      'GET',
      `/servicePrincipals?$filter=appId eq '${appId}'&$select=id,appId,displayName`
    );

    return result.value?.[0] ?? null;
  }

  async ensureServicePrincipal(appId) {
    const existing = await this.findServicePrincipalByAppId(appId);
    if (existing) {
      return { ...existing, created: false };
    }

    const created = await this.request('POST', '/servicePrincipals', { appId });
    return { ...created, created: true };
  }

  async ensureServicePrincipalWithRetry(appId, attempts = 8, delayMs = 4000) {
    let lastError;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        return await this.ensureServicePrincipal(appId);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const retryable = message.includes('NoBackingApplicationObject');
        if (!retryable || attempt === attempts) {
          throw error;
        }

        lastError = error;
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    throw lastError ?? new Error('Failed to create service principal.');
  }

  async ensureOauth2PermissionGrant(clientSpId, resourceSpId, scopeValue) {
    const grants = await this.request(
      'GET',
      `/oauth2PermissionGrants?$filter=clientId eq '${clientSpId}' and resourceId eq '${resourceSpId}'`
    );

    const existing = grants.value?.[0];
    if (!existing) {
      return this.request('POST', '/oauth2PermissionGrants', {
        clientId: clientSpId,
        consentType: 'AllPrincipals',
        resourceId: resourceSpId,
        scope: scopeValue
      });
    }

    const existingScopes = new Set((existing.scope ?? '').split(' ').filter(Boolean));
    existingScopes.add(scopeValue);

    await this.request('PATCH', `/oauth2PermissionGrants/${existing.id}`, {
      scope: Array.from(existingScopes).join(' ')
    });

    return existing;
  }

  async ensureAppRoleAssignment(principalSpId, resourceSpId, appRoleId) {
    const assignments = await this.request('GET', `/servicePrincipals/${principalSpId}/appRoleAssignments`);
    const existing = assignments.value?.find(
      assignment => assignment.resourceId === resourceSpId && assignment.appRoleId === appRoleId
    );

    if (existing) {
      return existing;
    }

    return this.request('POST', `/servicePrincipals/${principalSpId}/appRoleAssignments`, {
      principalId: principalSpId,
      resourceId: resourceSpId,
      appRoleId
    });
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const configPath = args.config ?? './config/demo-config.sample.json';
  const outputPath = args.output ?? './output/app-registrations.generated.json';

  const configRaw = await fs.readFile(configPath, 'utf8');
  const config = JSON.parse(configRaw);

  const tenantATokenEnv = config.tenants.tenantA.tokenEnv;
  const tenantBTokenEnv = config.tenants.tenantB.tokenEnv;

  const tenantAToken = process.env[tenantATokenEnv];
  const tenantBToken = process.env[tenantBTokenEnv] ?? tenantAToken;

  if (!tenantAToken) {
    throw new Error(`Missing token in environment variable ${tenantATokenEnv}.`);
  }

  if (!tenantBToken) {
    throw new Error(`Missing token in environment variable ${tenantBTokenEnv}.`);
  }

  const tenantAClient = new GraphClient('tenantA', tenantAToken);
  const tenantBClient = new GraphClient('tenantB', tenantBToken);

  const [tenantAOrg, tenantBOrg] = await Promise.all([tenantAClient.getOrganization(), tenantBClient.getOrganization()]);

  if (config.tenants.tenantA.tenantId && config.tenants.tenantA.tenantId !== tenantAOrg.id) {
    throw new Error(`Tenant A token mismatch. Expected ${config.tenants.tenantA.tenantId}, got ${tenantAOrg.id}.`);
  }

  if (config.tenants.tenantB.tenantId && config.tenants.tenantB.tenantId !== tenantBOrg.id) {
    throw new Error(`Tenant B token mismatch. Expected ${config.tenants.tenantB.tenantId}, got ${tenantBOrg.id}.`);
  }

  const prefix = config.naming?.prefix ?? 'mt-jwt-demo';

  const app1 = await tenantAClient.ensureApplication({
    displayName: `${prefix}-tenant-a-frontend`,
    signInAudience: 'AzureADMyOrg',
    spa: {
      redirectUris: config.frontend?.redirectUris ?? ['http://localhost:4200']
    }
  });

  const app2 = await tenantAClient.ensureApplication({
    displayName: `${prefix}-tenant-a-api`,
    signInAudience: 'AzureADMyOrg'
  });

  const app3 = await tenantBClient.ensureApplication({
    displayName: `${prefix}-tenant-b-api-1`,
    signInAudience: 'AzureADMultipleOrgs'
  });

  const app4 = await tenantBClient.ensureApplication({
    displayName: `${prefix}-tenant-b-api-2`,
    signInAudience: 'AzureADMultipleOrgs'
  });

  const [app2Details, app3Details, app4Details] = await Promise.all([
    tenantAClient.getApplication(app2.id),
    tenantBClient.getApplication(app3.id),
    tenantBClient.getApplication(app4.id)
  ]);

  const app2ScopeId =
    app2Details.api?.oauth2PermissionScopes?.find(scope => scope.value === 'api-a.read')?.id ?? randomUUID();
  const app4ScopeId =
    app4Details.api?.oauth2PermissionScopes?.find(scope => scope.value === 'api-b2.read')?.id ?? randomUUID();
  const app3RoleId =
    app3Details.appRoles?.find(role => role.value === 'TenantB.Api1.Access')?.id ?? randomUUID();

  await tenantAClient.patchApplication(app2.id, {
    identifierUris: [`api://${app2.appId}`],
    api: {
      requestedAccessTokenVersion: 2,
      oauth2PermissionScopes: [
        {
          id: app2ScopeId,
          adminConsentDisplayName: 'Read Tenant A API',
          adminConsentDescription: 'Allow the app to read Tenant A API.',
          userConsentDisplayName: 'Read Tenant A API',
          userConsentDescription: 'Allow the app to read Tenant A API.',
          value: 'api-a.read',
          type: 'User',
          isEnabled: true
        }
      ]
    }
  });

  await tenantBClient.patchApplication(app3.id, {
    identifierUris: [`api://${app3.appId}`],
    api: {
      requestedAccessTokenVersion: 2
    },
    appRoles: [
      {
        id: app3RoleId,
        allowedMemberTypes: ['Application'],
        displayName: 'Tenant B API 1 access',
        description: 'Allows calling Tenant B API 1.',
        value: 'TenantB.Api1.Access',
        isEnabled: true
      }
    ]
  });

  await tenantBClient.patchApplication(app4.id, {
    identifierUris: [`api://${app4.appId}`],
    api: {
      requestedAccessTokenVersion: 2,
      oauth2PermissionScopes: [
        {
          id: app4ScopeId,
          adminConsentDisplayName: 'Read Tenant B API 2',
          adminConsentDescription: 'Allow the app to read Tenant B API 2.',
          userConsentDisplayName: 'Read Tenant B API 2',
          userConsentDescription: 'Allow the app to read Tenant B API 2.',
          value: 'api-b2.read',
          type: 'User',
          isEnabled: true
        }
      ]
    }
  });

  await tenantAClient.patchApplication(app1.id, {
    requiredResourceAccess: [
      {
        resourceAppId: app2.appId,
        resourceAccess: [
          {
            id: app2ScopeId,
            type: 'Scope'
          }
        ]
      },
      {
        resourceAppId: app4.appId,
        resourceAccess: [
          {
            id: app4ScopeId,
            type: 'Scope'
          }
        ]
      }
    ]
  });

  await tenantAClient.patchApplication(app2.id, {
    requiredResourceAccess: [
      {
        resourceAppId: app3.appId,
        resourceAccess: [
          {
            id: app3RoleId,
            type: 'Role'
          }
        ]
      }
    ]
  });

  const [app1SpA, app2SpA, app3SpB, app4SpB] = await Promise.all([
    tenantAClient.ensureServicePrincipal(app1.appId),
    tenantAClient.ensureServicePrincipal(app2.appId),
    tenantBClient.ensureServicePrincipal(app3.appId),
    tenantBClient.ensureServicePrincipal(app4.appId)
  ]);

  const [app3SpA, app4SpA] = await Promise.all([
    tenantAClient.ensureServicePrincipalWithRetry(app3.appId),
    tenantAClient.ensureServicePrincipalWithRetry(app4.appId)
  ]);

  await tenantAClient.ensureAppRoleAssignment(app2SpA.id, app3SpA.id, app3RoleId);
  await tenantAClient.ensureOauth2PermissionGrant(app1SpA.id, app2SpA.id, 'api-a.read');
  await tenantAClient.ensureOauth2PermissionGrant(app1SpA.id, app4SpA.id, 'api-b2.read');

  const secretDefinition = config.secrets?.app2ClientSecret ?? {
    displayName: 'tenant-a-api-client-secret',
    validityInMonths: 12
  };

  const app2Secret = await tenantAClient.addPassword(
    app2.id,
    secretDefinition.displayName,
    secretDefinition.validityInMonths
  );

  const summary = {
    generatedAtUtc: new Date().toISOString(),
    tenants: {
      tenantA: tenantAOrg,
      tenantB: tenantBOrg
    },
    applications: {
      app1Frontend: app1,
      app2TenantABackend: app2,
      app3TenantBBackend1: app3,
      app4TenantBBackend2: app4
    },
    servicePrincipals: {
      tenantA: {
        app1: app1SpA,
        app2: app2SpA,
        app3: app3SpA,
        app4: app4SpA
      },
      tenantB: {
        app3: app3SpB,
        app4: app4SpB
      }
    },
    permissionIds: {
      app2ScopeId,
      app3RoleId,
      app4ScopeId
    },
    app2ClientSecret: {
      keyId: app2Secret.keyId,
      displayName: app2Secret.displayName,
      secretText: app2Secret.secretText,
      hint: 'Store this immediately. It is shown only once.'
    }
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');

  console.log(`App registrations created/updated successfully.`);
  console.log(`Output: ${outputPath}`);
  console.log('Store app2ClientSecret.secretText securely.');
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
