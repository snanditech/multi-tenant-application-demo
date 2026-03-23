# Tenant A Backend .NET API (App 2)

## Purpose

- Exposes Tenant A protected API endpoint for frontend calls.
- Uses client credentials to call Tenant B API 1.

## Key Endpoints

- `GET /api/tenant-a/records` (requires delegated scope `api-a.read`)
- `GET /api/tenant-a/proxy-to-b1` (requires delegated scope `api-a.read`, then calls App 3)

## Run

```bash
dotnet restore
DownstreamApiB1__ClientSecret='<app2-client-secret>' dotnet run
```
