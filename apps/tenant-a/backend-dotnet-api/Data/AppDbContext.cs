using Microsoft.EntityFrameworkCore;
using TenantA.Backend.Api.Models;

namespace TenantA.Backend.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<TenantARecord> Records => Set<TenantARecord>();
}
