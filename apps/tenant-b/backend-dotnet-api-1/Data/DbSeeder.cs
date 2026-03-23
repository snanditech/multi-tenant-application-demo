using TenantB.Backend.Api1.Models;

namespace TenantB.Backend.Api1.Data;

public static class DbSeeder
{
    public static void Seed(AppDbContext dbContext)
    {
        if (dbContext.Records.Any())
        {
            return;
        }

        dbContext.Records.AddRange(
            new TenantBApi1Record { Name = "B1-Inventory-201", Description = "Tenant B API 1 sample record" },
            new TenantBApi1Record { Name = "B1-Inventory-202", Description = "Tenant B API 1 sample record" }
        );

        dbContext.SaveChanges();
    }
}
