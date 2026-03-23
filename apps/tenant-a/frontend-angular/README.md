# Tenant A Angular Frontend (App 1)

## Purpose

- Authenticates users in Tenant A with MSAL.
- Calls:
  - App 2 (`/api/tenant-a/records`)
  - App 2 -> App 3 chain (`/api/tenant-a/proxy-to-b1`)
  - App 4 (`/api/tenant-b-2/records`)

## Configure

Update `src/app/auth-config.ts` with actual Entra app IDs and tenant IDs.

## Run

```bash
npm install
npm start
```
