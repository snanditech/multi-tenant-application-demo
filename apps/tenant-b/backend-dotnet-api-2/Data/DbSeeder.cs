using TenantB.Backend.Api2.Models;

namespace TenantB.Backend.Api2.Data;

public static class DbSeeder
{
    public static void Seed(AppDbContext dbContext)
    {
        if (dbContext.Records.Any())
        {
            return;
        }

        dbContext.Records.AddRange(
            new TenantBApi2Record { Name = "B2-Billing-301", Description = "Tenant B API 2 sample record" },
            new TenantBApi2Record { Name = "B2-Billing-302", Description = "Tenant B API 2 sample record" }
        );

        dbContext.SaveChanges();
    }
}
