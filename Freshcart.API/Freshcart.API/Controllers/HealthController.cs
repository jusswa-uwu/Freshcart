using FreshCart.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class HealthController(AppDbContext db, IHostEnvironment env) : ControllerBase
{
    [HttpGet("db")]
    public async Task<IActionResult> CheckDatabase(CancellationToken cancellationToken)
    {
        if (!await db.Database.CanConnectAsync(cancellationToken))
            return StatusCode(503, new { status = "Unhealthy", message = "Cannot connect to DB" });

        var pending = await db.Database.GetPendingMigrationsAsync(cancellationToken);
        
        return Ok(new { 
            status = pending.Any() ? "PendingMigrations" : "Healthy",
            env = env.EnvironmentName
        });
    }
}
