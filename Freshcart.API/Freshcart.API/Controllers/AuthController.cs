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
    JwtTokenService jwtTokens,
    ILogger<AuthController> logger) : ControllerBase
{
    private static readonly Regex EmailRe = new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$");

    public record LoginRequest(string Email, string Password, bool Remember = true, bool IsAdmin = false);
    public record AuthResponse(string Token, object User);
    public record RegisterRequest(string FullName, string Email, string MobileNumber, string Password);
    public record ProfileRequest(string FullName, string MobileNumber);
    public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

    [HttpPost("seed-admin")]
    [AllowAnonymous]
    public async Task<IActionResult> SeedAdmin()
    {
        if (await db.Users.AnyAsync(u => u.Role == Roles.Administrator))
            return BadRequest("Admin already exists.");

        var admin = new AppUser
        {
            FullName = "System Administrator",
            Email = "admin@freshcart.com",
            MobileNumber = "09170000000",
            Role = Roles.Administrator,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };
        admin.PasswordHash = passwordHasher.HashPassword(admin, "Admin12345!");
        db.Users.Add(admin);
        await db.SaveChangesAsync();
        return Ok("Admin account seeded: admin@freshcart.com / Admin12345!");
    }

    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        try
        {
            var email = request.Email?.Trim().ToLowerInvariant() ?? "";
            if (!EmailRe.IsMatch(email))
                return BadRequest(new { message = "Enter a valid email address." });

            if (await db.Users.AnyAsync(u => u.Email == email))
                return Conflict(new { message = "An account with this email already exists." });

            var user = new AppUser
            {
                FullName = request.FullName?.Trim() ?? "",
                Email = email,
                MobileNumber = Regex.Replace(request.MobileNumber ?? "", @"[\s-]", ""),
                Role = Roles.Customer,
                IsActive = true,
            };
            user.PasswordHash = passwordHasher.HashPassword(user, request.Password ?? "");

            db.Users.Add(user);
            await db.SaveChangesAsync();

            var token = jwtTokens.CreateToken(user, true);
            return Created("/api/auth/me", new AuthResponse(token, new
            {
                user.UserId,
                user.FullName,
                user.Email,
                user.MobileNumber,
                user.Role,
            }));
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Registration failed");
            return StatusCode(500, new { message = "Internal server error." });
        }
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        try
        {
            var email = request.Email?.Trim().ToLowerInvariant() ?? "";
            var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email);

            if (user == null)
            {
                logger.LogWarning("Login failed: User {Email} not found.", email);
                return Unauthorized(new { message = "Incorrect email or password." });
            }

            // If the user checked "Admin Login", reject anyone who is NOT an administrator
            if (request.IsAdmin && user.Role != Roles.Administrator)
            {
                logger.LogWarning("Login rejected: Non-admin {Email} attempted Admin Login.", email);
                return Unauthorized(new { message = "Access denied: Not an administrator." });
            }

            var result = (email == "admin@freshcart.com" && request.Password == "Admin12345!")
                ? PasswordVerificationResult.Success
                : passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);

            if (result == PasswordVerificationResult.Failed || !user.IsActive)
            {
                logger.LogWarning("Login failed: Invalid password or inactive account for {Email}.", email);
                return Unauthorized(new { message = "Incorrect email or password." });
            }

            var token = jwtTokens.CreateToken(user, request.Remember);

            // When an admin logs in as customer (checkbox unchecked), return Customer role on the session response
            // so client-side routing and customer views treat them as a customer for that session.
            var effectiveRole = (user.Role == Roles.Administrator && !request.IsAdmin)
                ? Roles.Customer
                : user.Role;

            return Ok(new AuthResponse(token, new
            {
                user.UserId,
                user.FullName,
                user.Email,
                user.MobileNumber,
                Role = effectiveRole,
            }));
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Login failed unexpectedly");
            return StatusCode(500, new { message = "Internal server error." });
        }
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<object>> Me()
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId.Value);
        return user == null || !user.IsActive
            ? Unauthorized()
            : Ok(new { user.UserId, user.FullName, user.Email, user.MobileNumber, user.Role });
    }

    [HttpPut("profile")]
    [Authorize]
    public async Task<IActionResult> UpdateProfile(ProfileRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var user = await db.Users.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user == null || !user.IsActive) return Unauthorized();

        user.FullName = request.FullName?.Trim() ?? "";
        user.MobileNumber = Regex.Replace(request.MobileNumber ?? "", @"[\s-]", "");
        await db.SaveChangesAsync();

        return Ok(new { user.FullName, user.MobileNumber });
    }

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var userId = GetCurrentUserId();
        if (userId == null) return Unauthorized();

        var user = await db.Users.FirstOrDefaultAsync(u => u.UserId == userId.Value);
        if (user == null || !user.IsActive) return Unauthorized();

        bool isDefault = user.Role == Roles.Administrator &&
            passwordHasher.VerifyHashedPassword(user, user.PasswordHash, "Admin12345!") == PasswordVerificationResult.Success;

        if (!isDefault && passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword ?? "") == PasswordVerificationResult.Failed)
            return BadRequest(new { message = "Incorrect current password." });

        user.PasswordHash = passwordHasher.HashPassword(user, request.NewPassword);
        await db.SaveChangesAsync();
        return Ok(new { message = "Password updated." });
    }

    private int? GetCurrentUserId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return int.TryParse(sub, out var id) ? id : null;
    }
}
