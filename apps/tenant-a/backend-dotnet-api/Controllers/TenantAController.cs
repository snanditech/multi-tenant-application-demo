using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TenantA.Backend.Api.Data;
using TenantA.Backend.Api.Services;

namespace TenantA.Backend.Api.Controllers;

[ApiController]
[Route("api/tenant-a")]
public class TenantAController(AppDbContext dbContext, B1DownstreamClient downstreamClient) : ControllerBase
{
    [HttpGet("records")]
    [Authorize(Policy = "RequireApiAReadScope")]
    public async Task<IActionResult> GetRecords(CancellationToken cancellationToken)
    {
        var records = await dbContext.Records.AsNoTracking().ToListAsync(cancellationToken);
        return Ok(new
        {
            source = "tenant-a-backend-api",
            records,
            caller = User.Identity?.Name,
            tenant = User.FindFirst("tid")?.Value
        });
    }

    [HttpGet("proxy-to-b1")]
    [Authorize(Policy = "RequireApiAReadScope")]
    public async Task<IActionResult> ProxyToTenantBApi1(CancellationToken cancellationToken)
    {
        var downstreamResponse = await downstreamClient.GetSecurePayloadAsync(cancellationToken);
        return Ok(new
        {
            source = "tenant-a-backend-api",
            target = "tenant-b-backend-api-1",
            payload = downstreamResponse
        });
    }
}
