# App Registration Creation Guide (Cross-Tenant, Visual, Step-by-Step)

This document explains exactly how the demo can request Tenant B API permissions from a Tenant A app and what specific settings are required.

## 1. Core Answer To Your Question

You are **not** directly editing Tenant B apps from Tenant A.

The flow works because:

1. Tenant B admin creates App 3/App 4 as multi-tenant resources and exposes scope/role.
2. Tenant A app (App 1/App 2) adds `requiredResourceAccess` that references those resources.
3. Tenant A creates local service principals for Tenant B apps (enterprise app objects in Tenant A).
4. Tenant A admin grants consent in Tenant A (`oauth2PermissionGrant` / app role assignment).

So the permission is granted in Tenant A against Tenant A service principals, while resource definition remains in Tenant B.

## 2. Visual Flow

```mermaid
sequenceDiagram
    participant AdminB as Tenant B Admin
    participant B as Tenant B (Entra)
    participant AdminA as Tenant A Admin
    participant A as Tenant A (Entra)
    participant App1 as App 1 (SPA)
    participant App2 as App 2 (API)
    participant App4 as App 4 (Tenant B API2)
    participant App3 as App 3 (Tenant B API1)

    AdminB->>B: Create App3/App4 (AzureADMultipleOrgs)
    AdminB->>B: Expose App4 scope api-b2.read
    AdminB->>B: Expose App3 app role TenantB.Api1.Access

    AdminA->>A: Add requiredResourceAccess in App1 -> App4 scope
    AdminA->>A: Add requiredResourceAccess in App2 -> App3 role
    AdminA->>A: Create SP for App3/App4 in Tenant A
    AdminA->>A: Grant admin consent (App1->App4, App1->App2)
    AdminA->>A: Assign app role (App2->App3)

    App1->>A: Request token for api://App4/api-b2.read
    A->>App1: Delegated token (scp=api-b2.read)
    App1->>App4: Call API

    App2->>A: Client credentials for App3/.default
    A->>App2: App token (roles=TenantB.Api1.Access)
    App2->>App3: Call API
```

## 3. Required Settings Checklist

## 3.1 Tenant B Resource App Settings (Mandatory)

1. App 3 `signInAudience` must be `AzureADMultipleOrgs`.
2. App 4 `signInAudience` must be `AzureADMultipleOrgs`.
3. App 3 must expose app role `TenantB.Api1.Access` with `allowedMemberTypes: ["Application"]`.
4. App 4 must expose delegated scope `api-b2.read`.

If these are missing, Tenant A cannot request/grant those permissions.

## 3.2 Tenant A Consumer App Settings (Mandatory)

- App 1 must include `requiredResourceAccess` for App 2 scope `api-a.read`.
- App 1 must include `requiredResourceAccess` for App 4 scope `api-b2.read`.
- App 2 must include `requiredResourceAccess` for App 3 app role `TenantB.Api1.Access`.
- Service principals for App 3 and App 4 must exist in Tenant A.
- Admin consent and app role assignment must be granted in Tenant A.

## 3.3 UI-Only Step-By-Step (Azure Portal)

Use this section when you want to create everything manually in UI without Graph scripts.

### A. Build Tenant B Resource Apps

1. Switch directory to **Tenant B** in Azure Portal.
2. Go to **Microsoft Entra ID -> App registrations -> New registration**.
3. Create **App 3** with:
4. Name: `mt-jwt-demo-tenant-b-api-1`
5. Supported account types: `Accounts in any organizational directory (Any Microsoft Entra ID tenant - Multitenant)`
6. Open App 3 -> **App roles** -> **Create app role**:
7. Display name: `Tenant B API 1 access`
8. Allowed member types: `Applications`
9. Value: `TenantB.Api1.Access`
10. Description: `Allows calling Tenant B API 1.`
11. Enable: `Yes`
12. Save.
13. Open App 3 -> **Expose an API**.
14. Set Application ID URI to `api://<APP3_CLIENT_ID>` if not already set.
15. Create **App 4** similarly:
16. Name: `mt-jwt-demo-tenant-b-api-2`
17. Supported account types: `Multitenant`
18. Open App 4 -> **Expose an API**:
19. Set Application ID URI to `api://<APP4_CLIENT_ID>`.
20. Click **Add a scope** and create:
21. Scope name: `api-b2.read`
22. Who can consent: `Admins and users`
23. Admin consent display: `Read Tenant B API 2`
24. Admin consent description: `Allow the app to read Tenant B API 2.`
25. User consent display: `Read Tenant B API 2`
26. User consent description: `Allow the app to read Tenant B API 2.`
27. State: `Enabled`

### B. Build Tenant A Consumer Apps

1. Switch directory to **Tenant A**.
2. Create **App 1** (SPA):
3. Entra ID -> App registrations -> New registration
4. Name: `mt-jwt-demo-tenant-a-frontend`
5. Supported account types: `Accounts in this organizational directory only`
6. Platform (after create): **Single-page application**
7. Redirect URI: `http://localhost:4200`
8. Create **App 2** (API):
9. Name: `mt-jwt-demo-tenant-a-api`
10. Supported account types: `Single tenant`
11. Open App 2 -> **Expose an API** -> set Application ID URI `api://<APP2_CLIENT_ID>`.
12. Add scope:
13. Scope name: `api-a.read`
14. Display name: `Read Tenant A API`
15. Description: `Allow the app to read Tenant A API.`
16. State: `Enabled`

### C. Add Permissions In Tenant A (Equivalent to requiredResourceAccess)

1. Open **App 1** -> **API permissions** -> **Add a permission** -> **My APIs**.
2. Select `mt-jwt-demo-tenant-a-api` -> Delegated permissions -> check `api-a.read` -> Add.
3. Click **Add a permission** again -> **APIs my organization uses**.
4. Search `mt-jwt-demo-tenant-b-api-2` and select delegated `api-b2.read` -> Add.
5. Click **Grant admin consent for <Tenant A>** for App 1.
6. Open **App 2** -> **API permissions** -> **Add a permission** -> **APIs my organization uses**.
7. Search `mt-jwt-demo-tenant-b-api-1`.
8. Select **Application permissions** -> `TenantB.Api1.Access` -> Add.
9. Click **Grant admin consent for <Tenant A>** for App 2.

### D. Ensure Service Principals Exist In Tenant A

1. Go to **Enterprise applications -> All applications** in Tenant A.
2. Search for `mt-jwt-demo-tenant-b-api-1` and `mt-jwt-demo-tenant-b-api-2`.
3. If found, service principals are created correctly.
4. If not found, re-open App 1/App 2 API permissions and add the permission again from **APIs my organization uses**, then grant admin consent.

### E. Final Validation (Matches Your Screenshot)

1. App 1 -> API permissions should show:
2. `mt-jwt-demo-tenant-a-api / api-a.read` with status Granted.
3. `mt-jwt-demo-tenant-b-api-2 / api-b2.read` with status Granted.
4. App 2 -> API permissions should show:
5. `mt-jwt-demo-tenant-b-api-1 / TenantB.Api1.Access` as Application permission and Granted.

### F. Optional Tenant Policy Check (Only If Consent Fails)

1. Tenant A -> Entra ID -> External Identities -> Cross-tenant access settings.
2. Verify outbound collaboration/app access policy does not block Tenant B.
3. Tenant B should also not block inbound app access from Tenant A.
4. Some organizations restrict user consent; in that case use admin consent only.

## 4. Required Admin Permissions (Graph Tokens)

Use admin tokens with sufficient Graph delegated/application permissions. For this script, minimum practical set is:

- `Application.ReadWrite.All`
- `AppRoleAssignment.ReadWrite.All`
- `DelegatedPermissionGrant.ReadWrite.All`
- `Directory.ReadWrite.All` (or equivalent directory-wide admin capability)

Global Admin works because it can consent these Graph permissions and perform cross-tenant enterprise app consent operations.

## 5. Step-By-Step (Automated Script)

## 5.1 Prepare Config

Edit [demo-config.sample.json](/home/suman/multi-tenant-application-demo/infra/app-registrations/config/demo-config.sample.json) and save as `infra/app-registrations/config/demo-config.json`.

Example:

```json
{
  "naming": {
    "prefix": "mt-jwt-demo"
  },
  "tenants": {
    "tenantA": {
      "tenantId": "5d92641f-44f2-4ae8-8a0e-649d9accd515",
      "tokenEnv": "GRAPH_TOKEN_TENANT_A"
    },
    "tenantB": {
      "tenantId": "81f786a7-9e30-4bcd-b923-bccc6b025cb6",
      "tokenEnv": "GRAPH_TOKEN_TENANT_B"
    }
  },
  "frontend": {
    "redirectUris": [
      "http://localhost:4200"
    ]
  },
  "secrets": {
    "app2ClientSecret": {
      "displayName": "tenant-a-api-client-secret",
      "validityInMonths": 12
    }
  }
}
```

## 5.2 Export Tokens

```bash
export GRAPH_TOKEN_TENANT_A='<token-from-tenant-a-admin-context>'
export GRAPH_TOKEN_TENANT_B='<token-from-tenant-b-admin-context>'
```

## 5.3 Run Creation

```bash
cd infra/app-registrations
npm run create
```

Output file:

- [app-registrations.generated.json](/home/suman/multi-tenant-application-demo/infra/app-registrations/output/app-registrations.generated.json)

## 5.4 Verify In Portal (Visual Checks)

For **App 1** in Tenant A:

1. Entra admin center -> App registrations -> App 1 -> API permissions
2. Confirm `mt-jwt-demo-tenant-a-api` / `api-a.read` -> Granted
3. Confirm `mt-jwt-demo-tenant-b-api-2` / `api-b2.read` -> Granted

For **App 2** in Tenant A:

1. Entra admin center -> Enterprise applications -> App 3 service principal (in Tenant A)
2. Check app role assignment includes `TenantB.Api1.Access`.

## 6. Script Operation Mapping (What Is Added Where)

Mapping from script to behavior:

1. Create apps in both tenants.
2. Configure App 4 scope in Tenant B.
3. Configure App 3 app role in Tenant B.
4. Add `requiredResourceAccess` in App 1 (Tenant A) for App 4 scope.
5. Add `requiredResourceAccess` in App 2 (Tenant A) for App 3 role.
6. Create cross-tenant service principals in Tenant A for App 3/App 4.
7. Grant delegated consent in Tenant A using `oauth2PermissionGrant`.
8. Assign app role in Tenant A using `appRoleAssignments`.

Reference script:

- [create-app-registrations.mjs](/home/suman/multi-tenant-application-demo/infra/app-registrations/scripts/create-app-registrations.mjs)

## 7. Example Runtime Configuration

## 7.1 `.env` Example

```env
TENANT_A_ID=5d92641f-44f2-4ae8-8a0e-649d9accd515
TENANT_B_ID=81f786a7-9e30-4bcd-b923-bccc6b025cb6
APP1_CLIENT_ID=<app1-client-id>
APP2_CLIENT_ID=<app2-client-id>
APP3_CLIENT_ID=<app3-client-id>
APP4_CLIENT_ID=<app4-client-id>
APP2_CLIENT_SECRET=<app2-client-secret>
APP2_SCOPE=api://<app2-client-id>/api-a.read
APP3_SCOPE_DEFAULT=<app3-client-id>/.default
APP4_SCOPE=api://<app4-client-id>/api-b2.read
```

## 7.2 Angular `environment.ts` Example

```ts
export const environment = {
  production: false,
  auth: {
    tenantId: '<TENANT_A_ID>',
    clientId: '<APP1_CLIENT_ID>',
    redirectUri: 'http://localhost:4200'
  },
  api: {
    app2ClientId: '<APP2_CLIENT_ID>',
    app4ClientId: '<APP4_CLIENT_ID>',
    app2Scope: 'api://<APP2_CLIENT_ID>/api-a.read',
    app4Scope: 'api://<APP4_CLIENT_ID>/api-b2.read',
    app2RecordsUrl: 'http://localhost:5002/api/tenant-a/records',
    app2ProxyUrl: 'http://localhost:5002/api/tenant-a/proxy-to-b1',
    app4RecordsUrl: 'http://localhost:5004/api/tenant-b-2/records'
  }
};
```

## 7.3 App 2 `appsettings.json` Example

```json
{
  "AzureAd": {
    "TenantId": "<TENANT_A_ID>",
    "Audience": "<APP2_CLIENT_ID>",
    "AllowedTenantIds": [
      "<TENANT_A_ID>"
    ]
  },
  "DownstreamApiB1": {
    "TokenEndpoint": "https://login.microsoftonline.com/<TENANT_A_ID>/oauth2/v2.0/token",
    "ClientId": "<APP2_CLIENT_ID>",
    "Scope": "<APP3_CLIENT_ID>/.default",
    "BaseUrl": "http://localhost:5003"
  }
}
```

Set secret through environment variable only:

```bash
export DownstreamApiB1__ClientSecret="$APP2_CLIENT_SECRET"
```

## 8. Common Failure Reasons

1. App 3/App 4 not set as `AzureADMultipleOrgs`.
2. App 4 scope or App 3 app role missing.
3. Tenant A service principal for App 3/App 4 not created.
4. Missing admin consent in Tenant A.
5. Token from wrong tenant context.
6. Graph token lacks required Graph permissions.
