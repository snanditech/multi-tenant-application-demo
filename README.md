# Multi-Tenant Azure AD JWT Access Control Demo

This repository provides a demo workspace for JWT-based access control across two Microsoft Entra ID (Azure AD) tenants.

## Applications

- `apps/tenant-a/frontend-angular`: Tenant A Angular frontend (App 1)
- `apps/tenant-a/backend-dotnet-api`: Tenant A .NET backend API (App 2)
- `apps/tenant-b/backend-dotnet-api-1`: Tenant B .NET backend API (App 3)
- `apps/tenant-b/backend-dotnet-api-2`: Tenant B .NET backend API (App 4)

## Required Access Flows

- App 1 -> App 2 (frontend calls Tenant A API)
- App 2 -> App 3 (Tenant A API calls Tenant B API 1)
- App 1 -> App 4 (frontend calls Tenant B API 2)

## Infrastructure Automation

`infra/app-registrations` contains scripts that create Entra app registrations and service principals through Microsoft Graph using manually supplied global admin token(s).

## Documentation

- `docs/requirements.md`: detailed requirements and assumptions
- `docs/setup-guide.md`: step-by-step setup
- `docs/architecture.md`: architecture and access-control matrix
- `docs/app-registration-step-by-step.md`: visual step-by-step app registration and cross-tenant consent guide

## Notes

- This environment did not include `.NET SDK`, so project files were scaffolded directly. Build and run on a machine with .NET SDK 8+.

## Run All Apps In Parallel

```bash
cd /home/suman/multi-tenant-application-demo
./scripts/start-all.sh
```

- Logs are written to `.logs/`
- Running PIDs are tracked in `.run/start-all.pids`
- Stop all with `Ctrl+C`

Windows batch script:

```bat
cd /d C:\path\to\multi-tenant-application-demo
scripts\start-all.bat
```
