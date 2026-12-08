using System.Security.Claims;
using FreshCart.Api.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Auth;

/// <summary>
/// Loads the user's current active role from PostgreSQL on each authenticated request,
/// so role changes and account deactivations take effect immediately.
/// </summary>
public class DbRoleClaimsTransformation(AppDbContext db) : IClaimsTransformation
{
    public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
    {
        if (principal.Identity?.IsAuthenticated != true || principal.HasClaim(c => c.Type == ClaimTypes.Role))
            return principal;

        var sub = principal.FindFirstValue("sub")
            ?? principal.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!int.TryParse(sub, out var userId))
            return principal;

        var role = await db.Users
            .AsNoTracking()
            .Where(u => u.UserId == userId && u.IsActive)
            .Select(u => u.Role)
            .FirstOrDefaultAsync();

        if (role is not null)
        {
            var identity = new ClaimsIdentity();
            identity.AddClaim(new Claim(ClaimTypes.Role, role));
            principal.AddIdentity(identity);
        }

        return principal;
    }
}
