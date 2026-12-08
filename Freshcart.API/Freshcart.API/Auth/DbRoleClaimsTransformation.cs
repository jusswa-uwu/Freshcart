using System.Security.Claims;
using FreshCart.Api.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Auth;

/// <summary>
/// Firebase proves who the user is. The role comes from our own database,
/// so a customer can never give themselves the Administrator role.
/// </summary>
public class DbRoleClaimsTransformation(AppDbContext db) : IClaimsTransformation
{
    public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
    {
        if (principal.Identity?.IsAuthenticated != true || principal.HasClaim(c => c.Type == ClaimTypes.Role))
            return principal;

        var uid = principal.FindFirstValue("user_id")
            ?? principal.FindFirstValue("sub")
            ?? principal.FindFirstValue(ClaimTypes.NameIdentifier);

        if (uid is null)
            return principal;

        var role = await db.Users
            .AsNoTracking()
            .Where(u => u.FirebaseUid == uid)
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
