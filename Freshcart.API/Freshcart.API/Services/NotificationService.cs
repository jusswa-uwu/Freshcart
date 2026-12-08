using FreshCart.Api.Data;
using FreshCart.Api.Models;
using FreshCart.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Services;

public class NotificationService(AppDbContext db, ISmsService smsService, ILogger<NotificationService> logger)
{
    public async Task NotifyOrderStatusChangedAsync(int orderId)
    {
        var order = await db.Orders
            .Include(o => o.Customer)
            .FirstOrDefaultAsync(o => o.OrderId == orderId);

        if (order == null) return;

        string message = order.Status switch
        {
            OrderStatus.Confirmed => $"FreshCart: Your order #{order.OrderId} is confirmed!",
            OrderStatus.OutForDelivery => $"FreshCart: Your order #{order.OrderId} is out for delivery!",
            OrderStatus.Delivered => $"FreshCart: Your order #{order.OrderId} has been delivered. Thank you!",
            _ => ""
        };

        if (string.IsNullOrEmpty(message)) return;

        var notification = new Notification
        {
            OrderId = orderId,
            Channel = NotificationChannel.Sms,
            Message = message,
            Status = NotificationStatus.Pending,
            SentAt = null
        };

        db.Notifications.Add(notification);
        await db.SaveChangesAsync();

        // Retry mechanism: 3 attempts
        for (int i = 0; i < 3; i++)
        {
            bool success = await smsService.SendSmsAsync(order.Customer.MobileNumber, message);
            if (success)
            {
                notification.Status = NotificationStatus.Sent;
                notification.SentAt = DateTime.UtcNow;
                break;
            }
            await Task.Delay(1000 * (i + 1)); // Exponential backoff
        }

        if (notification.Status == NotificationStatus.Pending)
            notification.Status = NotificationStatus.Failed;

        await db.SaveChangesAsync();
    }
}
