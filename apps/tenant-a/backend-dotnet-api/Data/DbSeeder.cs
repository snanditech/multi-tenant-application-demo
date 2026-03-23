using TenantA.Backend.Api.Models;

namespace TenantA.Backend.Api.Data;

public static class DbSeeder
{
    public static void Seed(AppDbContext dbContext)
    {
        if (dbContext.Records.Any())
        {
            return;
        }

        dbContext.Records.AddRange(
            new TenantARecord { Name = "A-Order-101", Description = "Tenant A sample record" },
            new TenantARecord { Name = "A-Order-102", Description = "Tenant A sample record" }
        );

        dbContext.SaveChanges();
    }
}
