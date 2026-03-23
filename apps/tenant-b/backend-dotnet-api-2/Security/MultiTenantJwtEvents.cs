using Microsoft.AspNetCore.Authentication.JwtBearer;

namespace TenantB.Backend.Api2.Security;

public static class MultiTenantJwtEvents
{
    public static JwtBearerEvents Build(string[] allowedTenantIds)
    {
        var allowedSet = new HashSet<string>(allowedTenantIds ?? Array.Empty<string>(), StringComparer.OrdinalIgnoreCase);

        return new JwtBearerEvents
        {
            OnTokenValidated = context =>
            {
                var tokenTenantId = context.Principal?.FindFirst("tid")?.Value;
                if (string.IsNullOrWhiteSpace(tokenTenantId) || allowedSet.Count == 0 || !allowedSet.Contains(tokenTenantId))
                {
                    context.Fail("Token tenant is not allowed.");
                }

                return Task.CompletedTask;
            }
        };
    }
}
