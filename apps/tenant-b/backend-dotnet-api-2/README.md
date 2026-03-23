# Tenant B Backend .NET API 2 (App 4)

## Purpose

- Accepts delegated user token from Tenant A frontend (App 1).
- Enforces scope claim `api-b2.read`.

## Key Endpoint

- `GET /api/tenant-b-2/records`

## Run

```bash
dotnet restore
dotnet run
```
