using FreshCart.Api.Data;
using FreshCart.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Services;

/// <summary>
/// Manages SMS notifications for order lifecycle stages (Confirmed, OutForDelivery, Delivered),
/// including database logging, delivery status tracking, and up to 3 retries (SRS Section 5.H).
/// </summary>
public class NotificationService(
    AppDbContext db,
    ISmsService smsService,
    IEmailService emailService,
    ILogger<NotificationService> logger)
{
    private const int MaxRetries = 3;

    public async Task<Notification?> NotifyOrderStatusChangedAsync(
        int orderId,
        CancellationToken cancellationToken = default)
    {
        var order = await db.Orders
            .Include(o => o.Customer)
            .FirstOrDefaultAsync(o => o.OrderId == orderId, cancellationToken);

        if (order is null)
        {
            logger.LogWarning("Cannot send notification: Order #{OrderId} was not found.", orderId);
            return null;
        }

        var message = order.Status switch
        {
            OrderStatus.Confirmed =>
                $"FreshCart: Your order #{order.OrderId} is Confirmed! We are preparing your fresh groceries.",
            OrderStatus.OutForDelivery =>
                $"FreshCart: Your order #{order.OrderId} is Out for Delivery! Our rider is on the way to your pinned Cebu address.",
            OrderStatus.Delivered =>
                $"FreshCart: Your order #{order.OrderId} has been Delivered. Thank you for shopping with FreshCart!",
            _ => string.Empty,
        };

        // SRS 5.H: Only send SMS on Confirmed, OutForDelivery, and Delivered.
        if (string.IsNullOrEmpty(message))
        {
            return null;
        }

        var notification = new Notification
        {
            OrderId = order.OrderId,
            Channel = NotificationChannel.Sms,
            Message = message,
            Status = NotificationStatus.Pending,
            SentAt = null,
        };

        db.Notifications.Add(notification);
        await db.SaveChangesAsync(cancellationToken);

        var sent = await SendWithRetryAsync(order.Customer.MobileNumber, message, cancellationToken);
        if (sent)
        {
            notification.Status = NotificationStatus.Sent;
            notification.SentAt = DateTime.UtcNow;
        }
        else
        {
            notification.Status = NotificationStatus.Failed;
            logger.LogError(
                "SMS notification #{NotificationId} for Order #{OrderId} failed after {MaxRetries} retries.",
                notification.NotificationId,
                order.OrderId,
                MaxRetries);
        }

        await db.SaveChangesAsync(cancellationToken);

        // Best-effort companion email notification (non-blocking if Gmail is unconfigured)
        if (!string.IsNullOrWhiteSpace(order.Customer.Email))
        {
            var subject = $"FreshCart Order #{order.OrderId} — {order.Status}";
            await emailService.SendEmailAsync(order.Customer.Email, subject, $"<p>{message}</p>");
        }

        return notification;
    }

    public async Task<bool> SendWithRetryAsync(
        string mobileNumber,
        string message,
        CancellationToken cancellationToken = default)
    {
        // Initial attempt + up to 3 retries on failure (SRS 5.H)
        for (var attempt = 0; attempt <= MaxRetries; attempt++)
        {
            if (attempt > 0)
            {
                logger.LogInformation(
                    "Retrying SMS to {MobileNumber} (retry {Attempt} of {MaxRetries})...",
                    mobileNumber,
                    attempt,
                    MaxRetries);
                await Task.Delay(TimeSpan.FromSeconds(attempt), cancellationToken);
            }

            if (await smsService.SendSmsAsync(mobileNumber, message, cancellationToken))
            {
                return true;
            }
        }

        return false;
    }
}
