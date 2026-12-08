using FreshCart.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/health")]
[AllowAnonymous]
public class HealthController(AppDbContext db, IHostEnvironment env) : ControllerBase
{
    /// <summary>Verifies PostgreSQL connectivity, PostGIS availability, and migration status.</summary>
    [HttpGet("db")]
    public async Task<IActionResult> CheckDatabase(CancellationToken cancellationToken)
    {
        if (!await db.Database.CanConnectAsync(cancellationToken))
        {
            return env.IsDevelopment()
                ? StatusCode(StatusCodes.Status503ServiceUnavailable, new
                {
                    status = "Unhealthy",
                    message = "Cannot connect to PostgreSQL. Verify ConnectionStrings:Default and ensure PostgreSQL is running.",
                })
                : StatusCode(StatusCodes.Status503ServiceUnavailable, new { status = "Unhealthy" });
        }

        var applied = (await db.Database.GetAppliedMigrationsAsync(cancellationToken)).ToList();
        var pending = (await db.Database.GetPendingMigrationsAsync(cancellationToken)).ToList();

        if (!env.IsDevelopment())
        {
            return Ok(new { status = pending.Count == 0 ? "Healthy" : "Degraded" });
        }

        string? postgisVersion = null;
        await db.Database.OpenConnectionAsync(cancellationToken);
        try
        {
            await using var cmd = db.Database.GetDbConnection().CreateCommand();
            cmd.CommandText = "SELECT extversion FROM pg_extension WHERE extname = 'postgis';";
            postgisVersion = (await cmd.ExecuteScalarAsync(cancellationToken)) as string;
        }
        finally
        {
            await db.Database.CloseConnectionAsync();
        }

        int? seededCategories = applied.Count > 0 && pending.Count == 0
            ? await db.Categories.CountAsync(cancellationToken)
            : null;

        return Ok(new
        {
            status = pending.Count == 0 ? "Healthy" : "PendingMigrations",
            postgisEnabled = postgisVersion is not null,
            postgisVersion,
            appliedMigrations = applied,
            pendingMigrations = pending,
            seededCategories,
        });
    }
}
