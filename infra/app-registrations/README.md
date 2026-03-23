# App Registration Automation (Microsoft Graph)

This folder creates the Entra app registrations needed for this multi-tenant JWT demo.

## Input

- Global admin token for Tenant A in `GRAPH_TOKEN_TENANT_A`
- Global admin token for Tenant B in `GRAPH_TOKEN_TENANT_B`

If both tenants can be administered by one token and the token belongs to the correct tenant context, you can set only `GRAPH_TOKEN_TENANT_A` and reuse it.

## Create registrations

```bash
cd infra/app-registrations
npm run create
```

Or with explicit args:

```bash
node ./scripts/create-app-registrations.mjs \
  --config ./config/demo-config.sample.json \
  --output ./output/app-registrations.generated.json
```

## What is created

- App 1: Tenant A frontend (SPA)
- App 2: Tenant A backend API (scope: `api-a.read`)
- App 3: Tenant B backend API 1 (app role: `TenantB.Api1.Access`)
- App 4: Tenant B backend API 2 (scope: `api-b2.read`)
- Required resource access relationships
- Service principals in home and cross-tenant contexts needed for token issuance
- App role assignment (App 2 -> App 3)
- OAuth2 delegated permission grants for App 1 to App 2 and App 4
- One client secret for App 2

## Output

Generated values are written to `output/app-registrations.generated.json`.

Do not commit generated secrets.
