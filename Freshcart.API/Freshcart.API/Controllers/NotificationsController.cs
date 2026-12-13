using System.Text.RegularExpressions;
using FreshCart.Api.Data;
using FreshCart.Api.Models;
using FreshCart.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize(Roles = Roles.Administrator)]
public class NotificationsController(
    AppDbContext db,
    NotificationService notificationService) : ControllerBase
{
    private static readonly Regex MobileRe = new(@"^(09\d{9}|\+639\d{9})$");

    public record TestSmsRequest(string MobileNumber, string? Message);
    public record OrderStatusSmsRequest(string Status);

    /// <summary>Returns SMS notification logs ordered by newest first (SRS 5.H).</summary>
    [HttpGet]
    public async Task<IActionResult> GetLogs(CancellationToken cancellationToken)
    {
        var logs = await db.Notifications
            .AsNoTracking()
            .Include(n => n.Order)
                .ThenInclude(o => o.Customer)
            .OrderByDescending(n => n.NotificationId)
            .Take(100)
            .Select(n => new
            {
                n.NotificationId,
                n.OrderId,
                CustomerName = n.Order.Customer.FullName,
                MobileNumber = n.Order.Customer.MobileNumber,
                Channel = n.Channel.ToString(),
                n.Message,
                Status = n.Status.ToString(),
                n.SentAt,
            })
            .ToListAsync(cancellationToken);

        return Ok(logs);
    }

    /// <summary>Updates an order's status and triggers the corresponding Semaphore SMS notification.</summary>
    [HttpPost("order/{orderId:int}/status")]
    public async Task<IActionResult> UpdateOrderStatusAndNotify(
        int orderId,
        [FromBody] OrderStatusSmsRequest request,
        CancellationToken cancellationToken)
    {
        if (!Enum.TryParse<OrderStatus>(request.Status, ignoreCase: true, out var nextStatus))
        {
            return BadRequest(new { message = "Invalid order status." });
        }

        var order = await db.Orders.FirstOrDefaultAsync(o => o.OrderId == orderId, cancellationToken);
        if (order is null)
        {
            return NotFound(new { message = $"Order #{orderId} not found." });
        }

        order.Status = nextStatus;
        await db.SaveChangesAsync(cancellationToken);

        var notification = await notificationService.NotifyOrderStatusChangedAsync(orderId, cancellationToken);

        return Ok(new
        {
            orderId = order.OrderId,
            orderStatus = order.Status.ToString(),
            smsTriggered = notification is not null,
            smsStatus = notification?.Status.ToString(),
            sentAt = notification?.SentAt,
        });
    }

    /// <summary>Sends a test SMS via Semaphore with up to 3 retries to verify gateway connectivity.</summary>
    [HttpPost("test-sms")]
    public async Task<IActionResult> SendTestSms(
        [FromBody] TestSmsRequest request,
        CancellationToken cancellationToken)
    {
        var cleanMobile = Regex.Replace(request.MobileNumber ?? string.Empty, @"[\s-]", string.Empty);
        if (!MobileRe.IsMatch(cleanMobile))
        {
            return BadRequest(new
            {
                message = "Enter a valid Philippine mobile number (e.g. 09171234567 or +639171234567).",
            });
        }

        var text = string.IsNullOrWhiteSpace(request.Message)
            ? "FreshCart: Test SMS notification via Semaphore gateway is working!"
            : request.Message.Trim();

        var sent = await notificationService.SendWithRetryAsync(cleanMobile, text, cancellationToken);
        if (!sent)
        {
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                sent = false,
                message = "Semaphore SMS failed after 3 retries. Check `Semaphore:ApiKey` in user-secrets and backend logs.",
            });
        }

        return Ok(new
        {
            sent = true,
            mobileNumber = cleanMobile,
            message = "Test SMS sent successfully via Semaphore!",
        });
    }
}
