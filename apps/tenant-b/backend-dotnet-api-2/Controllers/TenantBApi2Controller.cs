using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TenantB.Backend.Api2.Data;

namespace TenantB.Backend.Api2.Controllers;

[ApiController]
[Route("api/tenant-b-2")]
public class TenantBApi2Controller(AppDbContext dbContext) : ControllerBase
{
    [HttpGet("records")]
    [Authorize(Policy = "RequireApiB2ReadScope")]
    public async Task<IActionResult> GetRecords(CancellationToken cancellationToken)
    {
        var records = await dbContext.Records.AsNoTracking().ToListAsync(cancellationToken);

        return Ok(new
        {
            source = "tenant-b-backend-api-2",
            access = "delegated-scope-enforced",
            caller = User.Identity?.Name,
            tenant = User.FindFirst("tid")?.Value,
            records
        });
    }
}
