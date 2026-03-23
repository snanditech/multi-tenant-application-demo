using Microsoft.EntityFrameworkCore;
using TenantB.Backend.Api1.Models;

namespace TenantB.Backend.Api1.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<TenantBApi1Record> Records => Set<TenantBApi1Record>();
}
