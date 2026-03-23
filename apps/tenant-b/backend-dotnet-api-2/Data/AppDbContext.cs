using Microsoft.EntityFrameworkCore;
using TenantB.Backend.Api2.Models;

namespace TenantB.Backend.Api2.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<TenantBApi2Record> Records => Set<TenantBApi2Record>();
}
