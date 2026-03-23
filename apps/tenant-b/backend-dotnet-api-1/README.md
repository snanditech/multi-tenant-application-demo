# Tenant B Backend .NET API 1 (App 3)

## Purpose

- Accepts application token from Tenant A backend (App 2).
- Enforces app-role claim `TenantB.Api1.Access`.

## Key Endpoint

- `GET /api/tenant-b-1/secure`

## Run

```bash
dotnet restore
dotnet run
```
