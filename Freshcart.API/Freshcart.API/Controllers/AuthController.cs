using System.Security.Claims;
using System.Text.RegularExpressions;
using FreshCart.Api.Data;
using FreshCart.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/auth")]
[Authorize] // every call needs a valid Firebase ID token
public class AuthController(AppDbContext db) : ControllerBase
{
    // 09xx xxx xxxx or +639xx xxx xxxx (NFR-026)
    private static readonly Regex MobileRe = new(@"^(09\d{9}|\+639\d{9})$");

    public record ProfileRequest(string FullName, string MobileNumber);
    public record ProfileResponse(int Id, string FullName, string Email, string MobileNumber, string Role);

    /// <summary>Creates the FreshCart profile right after the Firebase sign-up (FR-001).</summary>
    [HttpPost("profile")]
    public async Task<ActionResult<ProfileResponse>> CreateProfile(ProfileRequest request)
    {
        var uid = GetFirebaseUid();
        var tokenEmail = GetTokenEmail();
        if (uid is null || tokenEmail is null)
            return Unauthorized();

        var fullName = request.FullName?.Trim() ?? "";
        var mobile = Regex.Replace(request.MobileNumber ?? "", @"[\s-]", "");

        if (fullName.Length < 2)
            return BadRequest(new { message = "Enter your full name." });
        if (!MobileRe.IsMatch(mobile))
            return BadRequest(new { message = "Use a Philippine mobile number, like 0917 123 4567." });

        // Calling this twice for the same Firebase user is safe.
        var existing = await db.Users.FirstOrDefaultAsync(u => u.FirebaseUid == uid);
        if (existing is not null)
            return Ok(ToResponse(existing));

        var email = tokenEmail.ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { message = "An account with this email already exists." });

        var user = new AppUser
        {
            FirebaseUid = uid,
            FullName = fullName,
            Email = email,
            MobileNumber = mobile,
            Role = Roles.Customer, // staff roles are assigned by an administrator, never by the client
        };

        db.Users.Add(user);
        await db.SaveChangesAsync();

        return Created("/api/auth/me", ToResponse(user));
    }

    /// <summary>Returns the signed-in user's profile and role.</summary>
    [HttpGet("me")]
    public async Task<ActionResult<ProfileResponse>> Me()
    {
        var uid = GetFirebaseUid();
        if (uid is null)
            return Unauthorized();

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.FirebaseUid == uid);
        return user is null
            ? NotFound(new { message = "Profile not found." })
            : Ok(ToResponse(user));
    }

    /// <summary>Updates the signed-in user's full name and mobile number (SRS 5.A).</summary>
    [HttpPut("profile")]
    public async Task<ActionResult<ProfileResponse>> UpdateProfile(ProfileRequest request)
    {
        var uid = GetFirebaseUid();
        if (uid is null)
            return Unauthorized();

        var fullName = request.FullName?.Trim() ?? "";
        var mobile = Regex.Replace(request.MobileNumber ?? "", @"[\s-]", "");

        if (fullName.Length < 2)
            return BadRequest(new { message = "Enter your full name." });
        if (!MobileRe.IsMatch(mobile))
            return BadRequest(new { message = "Use a Philippine mobile number, like 0917 123 4567." });

        var user = await db.Users.FirstOrDefaultAsync(u => u.FirebaseUid == uid);
        if (user is null)
            return NotFound(new { message = "Profile not found." });

        user.FullName = fullName;
        user.MobileNumber = mobile;
        await db.SaveChangesAsync();

        return Ok(ToResponse(user));
    }

    private string? GetFirebaseUid() =>
        User.FindFirstValue("user_id")
        ?? User.FindFirstValue("sub")
        ?? User.FindFirstValue(ClaimTypes.NameIdentifier);

    private string? GetTokenEmail() =>
        User.FindFirstValue("email")
        ?? User.FindFirstValue(ClaimTypes.Email);

    private static ProfileResponse ToResponse(AppUser u) =>
        new(u.UserId, u.FullName, u.Email, u.MobileNumber, u.Role);
}
