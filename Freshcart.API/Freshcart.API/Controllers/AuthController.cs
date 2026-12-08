using System.Security.Claims;
using System.Text.RegularExpressions;
using FreshCart.Api.Auth;
using FreshCart.Api.Data;
using FreshCart.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    AppDbContext db,
    IPasswordHasher<AppUser> passwordHasher,
    JwtTokenService jwtTokens) : ControllerBase
{
    private static readonly Regex EmailRe = new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$");
    // 09xx xxx xxxx or +639xx xxx xxxx (NFR-026)
    private static readonly Regex MobileRe = new(@"^(09\d{9}|\+639\d{9})$");

    public record RegisterRequest(
        string FullName,
        string Email,
        string MobileNumber,
        string Password);

    public record LoginRequest(
        string Email,
        string Password,
        bool Remember = true);

    public record ProfileRequest(string FullName, string MobileNumber);

    public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

    public record ProfileResponse(
        int Id,
        string FullName,
        string Email,
        string MobileNumber,
        string Role);

    public record AuthResponse(string Token, ProfileResponse User);

    /// <summary>Registers a new Customer account in PostgreSQL and returns a JWT (SRS 5.A).</summary>
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        var fullName = request.FullName?.Trim() ?? "";
        var email = request.Email?.Trim().ToLowerInvariant() ?? "";
        var mobile = Regex.Replace(request.MobileNumber ?? "", @"[\s-]", "");
        var password = request.Password ?? "";

        if (fullName.Length < 2)
            return BadRequest(new { message = "Enter your full name." });
        if (!EmailRe.IsMatch(email))
            return BadRequest(new { message = "Enter a valid email address." });
        if (!MobileRe.IsMatch(mobile))
            return BadRequest(new { message = "Use a Philippine mobile number, like 0917 123 4567." });
        if (!IsValidPassword(password))
            return BadRequest(new { message = "Use at least 8 characters, including a number." });

        if (await db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { message = "An account with this email already exists." });

        var user = new AppUser
        {
            FullName = fullName,
            Email = email,
            MobileNumber = mobile,
            Role = Roles.Customer, // staff roles are assigned by an administrator, never by self-registration
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };
        user.PasswordHash = passwordHasher.HashPassword(user, password);

        db.Users.Add(user);
        await db.SaveChangesAsync();

        var token = jwtTokens.CreateToken(user, remember: true);
        return Created("/api/auth/me", new AuthResponse(token, ToResponse(user)));
    }

    /// <summary>Authenticates a user against PostgreSQL and issues a JWT (SRS 5.A).</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var email = request.Email?.Trim().ToLowerInvariant() ?? "";
        var password = request.Password ?? "";

        if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(password))
            return BadRequest(new { message = "Enter your email and password." });

        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is null)
            return Unauthorized(new { message = "Incorrect email or password." });

        var result = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, password);
        if (result == PasswordVerificationResult.Failed)
            return Unauthorized(new { message = "Incorrect email or password." });

        if (!user.IsActive)
            return Unauthorized(new { message = "This account has been deactivated." });

        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = passwordHasher.HashPassword(user, password);
            await db.SaveChangesAsync();
        }

        var token = jwtTokens.CreateToken(user, request.Remember);
        return Ok(new AuthResponse(token, ToResponse(user)));
    }

    /// <summary>Returns the signed-in user's profile and role.</summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<ProfileResponse>> Me()
    {
        var userId = GetCurrentUserId();
        if (userId is null)
            return Unauthorized();

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null || !user.IsActive)
            return Unauthorized(new { message = "Session expired or account is inactive." });

        return Ok(ToResponse(user));
    }

    /// <summary>Updates the signed-in user's full name and mobile number (SRS 5.A).</summary>
    [HttpPut("profile")]
    [Authorize]
    public async Task<ActionResult<ProfileResponse>> UpdateProfile(ProfileRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId is null)
            return Unauthorized();

        var fullName = request.FullName?.Trim() ?? "";
        var mobile = Regex.Replace(request.MobileNumber ?? "", @"[\s-]", "");

        if (fullName.Length < 2)
            return BadRequest(new { message = "Enter your full name." });
        if (!MobileRe.IsMatch(mobile))
            return BadRequest(new { message = "Use a Philippine mobile number, like 0917 123 4567." });

        var user = await db.Users.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null || !user.IsActive)
            return Unauthorized(new { message = "Session expired or account is inactive." });

        user.FullName = fullName;
        user.MobileNumber = mobile;
        await db.SaveChangesAsync();

        return Ok(ToResponse(user));
    }

    /// <summary>Changes the signed-in user's password after verifying their current password.</summary>
    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId is null)
            return Unauthorized();

        var currentPassword = request.CurrentPassword ?? "";
        var newPassword = request.NewPassword ?? "";

        if (!IsValidPassword(newPassword))
            return BadRequest(new { message = "Use at least 8 characters, including a number." });

        var user = await db.Users.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user is null || !user.IsActive)
            return Unauthorized();

        var verify = passwordHasher.VerifyHashedPassword(user, user.PasswordHash, currentPassword);
        if (verify == PasswordVerificationResult.Failed)
            return BadRequest(new { message = "Your current password is incorrect." });

        user.PasswordHash = passwordHasher.HashPassword(user, newPassword);
        await db.SaveChangesAsync();

        return Ok(new { message = "Your password has been updated." });
    }

    private int? GetCurrentUserId()
    {
        var sub = User.FindFirstValue("sub")
            ?? User.FindFirstValue(ClaimTypes.NameIdentifier);

        return int.TryParse(sub, out var id) ? id : null;
    }

    private static bool IsValidPassword(string password) =>
        password.Length >= 8 && password.Any(char.IsDigit);

    private static ProfileResponse ToResponse(AppUser u) =>
        new(u.UserId, u.FullName, u.Email, u.MobileNumber, u.Role);
}
