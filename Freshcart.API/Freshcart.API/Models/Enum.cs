namespace FreshCart.Api.Models;

/// <summary>Distinguishes fixed-price items from items sold by weight (SRS 5.B).</summary>
public enum PricingType
{
    Fixed,
    Weight,
}

/// <summary>Order lifecycle stages from checkout through delivery (SRS 5.F).</summary>
public enum OrderStatus
{
    PendingPayment,
    Confirmed,
    Picking,
    Ready,
    OutForDelivery,
    Delivered,
    Cancelled,
}

/// <summary>Online payment states recorded from PayMongo webhooks (SRS 5.E).</summary>
public enum PaymentStatus
{
    Pending,
    Paid,
    Failed,
    Refunded,
}

/// <summary>Supported customer notification channels (SRS 5.H).</summary>
public enum NotificationChannel
{
    Sms,
    InApp,
}

/// <summary>Delivery status of an outbound notification (SRS 5.H).</summary>
public enum NotificationStatus
{
    Pending,
    Sent,
    Failed,
}
