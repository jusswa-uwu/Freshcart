using System.Security.Claims;
using System.Text.RegularExpressions;
using FreshCart.Api.Auth;
using FreshCart.Api.Data;
using FreshCart.Api.Models;
using FreshCart.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/rider")]
public class RiderController(
    AppDbContext db,
    IPasswordHasher<AppUser> passwordHasher,
    JwtTokenService jwtTokens,
    NotificationService notificationService) : ControllerBase
{
    private static readonly Regex EmailRe = new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$");
    private static readonly Regex MobileRe = new(@"^(09\d{9}|\+639\d{9})$");

    public record RiderRegisterRequest(string FullName, string Email, string MobileNumber, string Password);

    /// <summary>Registers a new Delivery Rider account and returns a signed JWT.</summary>
    [HttpPost("register")]
    [AllowAnonymous]
    public async Task<IActionResult> RegisterRider(
        [FromBody] RiderRegisterRequest request,
        CancellationToken cancellationToken)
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
            return BadRequest(new { message = "Use a Philippine mobile number (e.g. 09171234567)." });
        if (password.Length < 8 || !password.Any(char.IsDigit))
            return BadRequest(new { message = "Password must be at least 8 characters with a number." });

        if (await db.Users.AnyAsync(u => u.Email == email, cancellationToken))
            return Conflict(new { message = "An account with this email already exists." });

        var rider = new AppUser
        {
            FullName = fullName,
            Email = email,
            MobileNumber = mobile,
            Role = Roles.Rider,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };
        rider.PasswordHash = passwordHasher.HashPassword(rider, password);

        db.Users.Add(rider);
        await db.SaveChangesAsync(cancellationToken);

        var token = jwtTokens.CreateToken(rider, remember: true);
        return Created("/api/auth/me", new
        {
            token,
            user = new
            {
                rider.UserId,
                rider.FullName,
                rider.Email,
                rider.MobileNumber,
                rider.Role,
            },
        });
    }

    /// <summary>Returns customer orders available for pickup and orders assigned to the current Rider.</summary>
    [HttpGet("orders")]
    [Authorize(Roles = Roles.Rider)]
    public async Task<IActionResult> GetRiderOrders(CancellationToken cancellationToken)
    {
        var riderId = GetCurrentRiderId();
        if (riderId is null) return Unauthorized();

        var orders = await db.Orders
            .AsNoTracking()
            .Include(o => o.Customer)
            .Include(o => o.Address)
            .Include(o => o.Slot)
            .Where(o =>
                ((o.Status == OrderStatus.Confirmed || o.Status == OrderStatus.Ready) &&
                 (o.RiderId == null || o.RiderId == riderId.Value)) ||
                o.RiderId == riderId.Value)
            .OrderByDescending(o => o.OrderId)
            .Select(o => new
            {
                o.OrderId,
                CustomerName = o.Customer.FullName,
                CustomerMobile = o.Customer.MobileNumber,
                AddressLine = o.Address.AddressLine,
                Latitude = o.Address.Latitude,
                Longitude = o.Address.Longitude,
                o.TotalAmount,
                Status = o.Status.ToString(),
                IsAssignedToMe = o.RiderId == riderId.Value,
                DeliveryWindow = $"{o.Slot.SlotDate:MMM dd} · 10:00 AM – 12:00 PM",
            })
            .ToListAsync(cancellationToken);

        return Ok(orders);
    }

    /// <summary>Assigns the order to this Rider, marks it Out for Delivery, and notifies the customer via SMS.</summary>
    [HttpPost("orders/{orderId:int}/accept")]
    [Authorize(Roles = Roles.Rider)]
    public async Task<IActionResult> AcceptOrder(int orderId, CancellationToken cancellationToken)
    {
        var riderId = GetCurrentRiderId();
        if (riderId is null) return Unauthorized();

        var order = await db.Orders.FirstOrDefaultAsync(o => o.OrderId == orderId, cancellationToken);
        if (order is null)
            return NotFound(new { message = "Order not found." });

        if (order.RiderId is not null && order.RiderId != riderId.Value)
            return Conflict(new { message = "This order has already been accepted by another rider." });

        order.RiderId = riderId.Value;
        order.Status = OrderStatus.OutForDelivery;
        await db.SaveChangesAsync(cancellationToken);

        await notificationService.NotifyOrderStatusChangedAsync(order.OrderId, cancellationToken);

        return Ok(new
        {
            order.OrderId,
            status = order.Status.ToString(),
            message = $"Order #{order.OrderId} is now Out for Delivery.",
        });
    }

    /// <summary>Marks an assigned order as Delivered and sends the Delivered SMS notification.</summary>
    [HttpPost("orders/{orderId:int}/deliver")]
    [Authorize(Roles = Roles.Rider)]
    public async Task<IActionResult> MarkDelivered(int orderId, CancellationToken cancellationToken)
    {
        var riderId = GetCurrentRiderId();
        if (riderId is null) return Unauthorized();

        var order = await db.Orders.FirstOrDefaultAsync(o => o.OrderId == orderId, cancellationToken);
        if (order is null)
            return NotFound(new { message = "Order not found." });

        if (order.RiderId != riderId.Value)
            return Forbid();

        order.Status = OrderStatus.Delivered;
        await db.SaveChangesAsync(cancellationToken);

        await notificationService.NotifyOrderStatusChangedAsync(order.OrderId, cancellationToken);

        return Ok(new
        {
            order.OrderId,
            status = order.Status.ToString(),
            message = $"Order #{order.OrderId} marked as Delivered!",
        });
    }

    private int? GetCurrentRiderId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        return int.TryParse(sub, out var id) ? id : null;
    }
}
