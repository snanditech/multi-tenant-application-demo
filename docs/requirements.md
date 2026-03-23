# Requirements: Multi-Tenant JWT Access Control Demo

## 1. Objective

Build a demo solution showing JWT-based authorization across two Microsoft Entra ID (Azure AD) tenants with these enforced access paths:

1. App 1 (Tenant A Angular frontend) -> App 2 (Tenant A .NET backend API)
2. App 2 (Tenant A .NET backend API) -> App 3 (Tenant B .NET backend API 1)
3. App 1 (Tenant A Angular frontend) -> App 4 (Tenant B .NET backend API 2)

## 2. Applications

- App 1: Tenant A frontend Angular SPA
- App 2: Tenant A backend .NET API
- App 3: Tenant B backend .NET API 1
- App 4: Tenant B backend .NET API 2

## 3. Access Control Requirements

- App 2 must accept delegated user access token with scope `api-a.read`.
- App 3 must accept application token from App 2 with app role `TenantB.Api1.Access`.
- App 4 must accept delegated user access token with scope `api-b2.read`.
- APIs must validate JWT audience and tenant (`tid`) against configured allowed tenant IDs.
- APIs must deny requests when required scope/role is missing.

## 4. App Registration Automation Requirements

App registration automation must exist in a separate folder and use Microsoft Graph API calls.

- Input tokens are provided manually by operator via environment variables.
- Script must create/update registrations for all 4 applications.
- Script must configure:
  - Exposed scopes and app roles
  - Required resource access links
  - Service principals for cross-tenant token issuance
  - App role assignment (App 2 to App 3)
  - OAuth2 delegated permission grants for App 1 to App 2 and App 4
  - Client secret generation for App 2
- Script must generate output JSON with app IDs/object IDs/secret metadata.

## 5. Data and Backend Requirements

- Each backend API must include its own local SQLite demo database.
- Each backend API must seed sample records.
- Each backend API must expose protected endpoint(s) returning demo data.

## 6. Frontend Requirements

- Frontend must authenticate user with MSAL.
- Frontend must call App 2 and App 4 with correct tokens.
- Frontend must expose button/action for App 2 -> App 3 chained call.
- Frontend must show API response payloads and error states.

## 7. Repository and Foldering Requirements

- All applications must have dedicated folders.
- Infrastructure and app registration scripts must be in dedicated infra folder.
- Requirements and setup documents must be stored as markdown under `docs/`.
- Git version control must be initialized.

## 8. Out of Scope

- Production hardening (Key Vault, managed identity, WAF, private networking)
- CI/CD pipeline automation
- Automated integration test suites for cloud tenants
