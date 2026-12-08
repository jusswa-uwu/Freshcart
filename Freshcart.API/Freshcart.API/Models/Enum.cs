namespace FreshCart.Api.Models;

public enum PricingType
{
    Fixed,
    Weight
}

public enum OrderStatus
{
    PendingPayment,
    Confirmed,
    Picking,
    Ready,
    OutForDelivery,
    Delivered,
    Cancelled
}

public enum PaymentStatus
{
    Pending,
    Paid,
    Failed,
    Refunded
}

public enum NotificationChannel
{
    Sms,
    InApp
}

public enum NotificationStatus
{
    Pending,
    Sent,
    Failed
}
