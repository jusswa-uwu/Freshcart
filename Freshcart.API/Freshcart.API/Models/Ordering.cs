namespace FreshCart.Api.Models;

public class Order
{
    public int OrderId { get; set; }

    public int CustomerId { get; set; }
    public AppUser Customer { get; set; } = null!;

    public int AddressId { get; set; }
    public Address Address { get; set; } = null!;

    public int SlotId { get; set; }
    public DeliverySlot Slot { get; set; } = null!;

    /// <summary>Picker and rider are assigned by an administrator (FR-044), so they start empty.</summary>
    public int? PickerId { get; set; }
    public AppUser? Picker { get; set; }
    public int? RiderId { get; set; }
    public AppUser? Rider { get; set; }

    public OrderStatus Status { get; set; } = OrderStatus.PendingPayment;
    /// <summary>"replace", "remove" or "contact" (FR-023).</summary>
    public string SubstitutionPref { get; set; } = "replace";
    public decimal TotalAmount { get; set; }

    public List<OrderItem> Items { get; set; } = [];
    public List<Payment> Payments { get; set; } = [];
    public List<Notification> Notifications { get; set; } = [];
}

public class OrderItem
{
    public int OrderItemId { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public int Quantity { get; set; }
    /// <summary>Weight recorded by the picker for weight-priced items (FR-046).</summary>
    public decimal? ActualWeight { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }

    public List<Refund> Refunds { get; set; } = [];
}

public class Payment
{
    public int PaymentId { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;

    /// <summary>The payment gateway's session or payment id. Unique, so a repeated webhook is detected (NFR-019).</summary>
    public string GatewayRef { get; set; } = "";
    public string Method { get; set; } = "";
    public decimal Amount { get; set; }
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public DateTime? PaidAt { get; set; }

    public List<Refund> Refunds { get; set; } = [];
}

public class Refund
{
    public int RefundId { get; set; }
    public int PaymentId { get; set; }
    public Payment Payment { get; set; } = null!;
    public int OrderItemId { get; set; }
    public OrderItem OrderItem { get; set; } = null!;

    public decimal Amount { get; set; }
    public string Reason { get; set; } = "";
}

public class Notification
{
    public int NotificationId { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public NotificationChannel Channel { get; set; }
    public string Message { get; set; } = "";
    public NotificationStatus Status { get; set; } = NotificationStatus.Pending;
    public DateTime? SentAt { get; set; }
}