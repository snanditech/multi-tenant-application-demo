# Setup Guide

## 1. Prerequisites

- Node.js 20+ (tested with Node 24)
- npm
- .NET SDK 8+ (required to build/run backend APIs)
- Two Entra tenants with admin access

## 2. Configure Graph Script

1. Copy and edit config:

```bash
cp infra/app-registrations/config/demo-config.sample.json infra/app-registrations/config/demo-config.json
```

2. Set tenant IDs and naming prefix in `demo-config.json`.

3. Export tokens manually (example):

```bash
export GRAPH_TOKEN_TENANT_A='<global_admin_token_for_tenant_a>'
export GRAPH_TOKEN_TENANT_B='<global_admin_token_for_tenant_b>'
```

## 3. Create App Registrations

```bash
cd infra/app-registrations
npm run create
```

Result file:

- `infra/app-registrations/output/app-registrations.generated.json`

Generate `.env` from output:

```bash
cd /home/suman/multi-tenant-application-demo
node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('infra/app-registrations/output/app-registrations.generated.json','utf8'));const lines=['TENANT_A_ID='+j.tenants.tenantA.id,'TENANT_B_ID='+j.tenants.tenantB.id,'APP1_CLIENT_ID='+j.applications.app1Frontend.appId,'APP2_CLIENT_ID='+j.applications.app2TenantABackend.appId,'APP3_CLIENT_ID='+j.applications.app3TenantBBackend1.appId,'APP4_CLIENT_ID='+j.applications.app4TenantBBackend2.appId,'APP2_CLIENT_SECRET='+j.app2ClientSecret.secretText,'APP2_SCOPE=api://'+j.applications.app2TenantABackend.appId+'/api-a.read','APP3_SCOPE_DEFAULT='+j.applications.app3TenantBBackend1.appId+'/.default','APP4_SCOPE=api://'+j.applications.app4TenantBBackend2.appId+'/api-b2.read'];fs.writeFileSync('.env',lines.join('\n')+'\n');"
source .env
```

## 4. Configure App Settings

Update placeholders in:

- `apps/tenant-a/frontend-angular/src/app/auth-config.ts`
- `apps/tenant-a/backend-dotnet-api/appsettings.json`
- `apps/tenant-b/backend-dotnet-api-1/appsettings.json`
- `apps/tenant-b/backend-dotnet-api-2/appsettings.json`

Use generated app IDs from the output file.

For App 2 downstream client secret, do **not** store it in `appsettings.json`.
Set it only through environment variable:

- `APP2_CLIENT_SECRET` in `.env` (used by `scripts/start-all.sh` / `scripts/start-all.bat`)
- or `DownstreamApiB1__ClientSecret` when running App 2 manually

## 5. Run Applications

### Frontend

```bash
cd apps/tenant-a/frontend-angular
npm install
npm start
```

### Backend APIs

Run each API in a separate terminal:

```bash
cd /home/suman/multi-tenant-application-demo
source .env
cd apps/tenant-a/backend-dotnet-api && DownstreamApiB1__ClientSecret="$APP2_CLIENT_SECRET" dotnet run
cd apps/tenant-b/backend-dotnet-api-1 && dotnet run
cd apps/tenant-b/backend-dotnet-api-2 && dotnet run
```

## 6. Test Scenarios

1. Sign in to frontend and call App 2 records endpoint.
2. Trigger App 2 -> App 3 proxy endpoint.
3. Call App 4 records endpoint directly from frontend.
4. Negative test: remove scope/role and verify `401/403`.
