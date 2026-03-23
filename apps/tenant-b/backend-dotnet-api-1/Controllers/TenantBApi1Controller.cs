using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TenantB.Backend.Api1.Data;

namespace TenantB.Backend.Api1.Controllers;

[ApiController]
[Route("api/tenant-b-1")]
public class TenantBApi1Controller(AppDbContext dbContext) : ControllerBase
{
    [HttpGet("secure")]
    [Authorize(Policy = "RequireTenantAApiRole")]
    public async Task<IActionResult> GetSecureData(CancellationToken cancellationToken)
    {
        var records = await dbContext.Records.AsNoTracking().ToListAsync(cancellationToken);

        return Ok(new
        {
            source = "tenant-b-backend-api-1",
            access = "app-role-enforced",
            tenant = User.FindFirst("tid")?.Value,
            callerAppId = User.FindFirst("appid")?.Value ?? User.FindFirst("azp")?.Value,
            records
        });
    }
}
