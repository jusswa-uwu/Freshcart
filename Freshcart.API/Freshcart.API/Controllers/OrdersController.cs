using System.Security.Claims;
using FreshCart.Api.Data;
using FreshCart.Api.Models;
using FreshCart.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController(
    AppDbContext db,
    NotificationService notificationService) : ControllerBase
{
    public record OrderItemInput(int ProductId, string Name, int Quantity, decimal UnitPrice);

    public record PlaceOrderRequest(
        string AddressLine,
        double Latitude,
        double Longitude,
        decimal Subtotal,
        decimal DeliveryFee,
        decimal TotalAmount,
        string PaymentMethod,
        string? GatewayRef,
        List<OrderItemInput>? Items);

    /// <summary>Creates a Confirmed order for Customer accounts only (Admins cannot order).</summary>
    [HttpPost]
    public async Task<IActionResult> PlaceOrder(
        [FromBody] PlaceOrderRequest request,
        CancellationToken cancellationToken)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (!int.TryParse(sub, out var customerId))
        {
            return Unauthorized();
        }

        var customer = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == customerId, cancellationToken);
        if (customer is null)
        {
            return Unauthorized();
        }

        // Server-side rule: Administrators and Staff cannot place customer orders
        if (customer.Role != Roles.Customer)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                message = "Administrator and staff accounts cannot place grocery orders.",
            });
        }

        var address = new Address
        {
            UserId = customerId,
            AddressLine = string.IsNullOrWhiteSpace(request.AddressLine) ? "Cebu City" : request.AddressLine.Trim(),
            Latitude = (decimal)request.Latitude,
            Longitude = (decimal)request.Longitude,
        };
        db.Addresses.Add(address);

        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(8));
        var slot = await db.DeliverySlots.FirstOrDefaultAsync(s => s.SlotDate == today, cancellationToken);
        if (slot is null)
        {
            slot = new DeliverySlot
            {
                SlotDate = today,
                StartTime = new TimeOnly(10, 0),
                EndTime = new TimeOnly(12, 0),
                MaxOrders = 50,
            };
            db.DeliverySlots.Add(slot);
        }

        await db.SaveChangesAsync(cancellationToken);

        var order = new Order
        {
            CustomerId = customerId,
            AddressId = address.AddressId,
            SlotId = slot.SlotId,
            Status = OrderStatus.Confirmed,
            SubstitutionPref = "replace",
            TotalAmount = request.TotalAmount,
        };

        db.Orders.Add(order);
        await db.SaveChangesAsync(cancellationToken);

        if (request.Items is { Count: > 0 })
        {
            var requestedIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
            var validProductIds = await db.Products
                .Where(p => requestedIds.Contains(p.ProductId))
                .Select(p => p.ProductId)
                .ToListAsync(cancellationToken);
            var validSet = validProductIds.ToHashSet();

            foreach (var item in request.Items.Where(i => validSet.Contains(i.ProductId) && i.Quantity > 0))
            {
                db.OrderItems.Add(new OrderItem
                {
                    OrderId = order.OrderId,
                    ProductId = item.ProductId,
                    Quantity = item.Quantity,
                    UnitPrice = item.UnitPrice,
                    LineTotal = item.UnitPrice * item.Quantity,
                });
            }
        }

        var isPaypal = string.Equals(request.PaymentMethod, "paypal", StringComparison.OrdinalIgnoreCase);
        var gatewayRef = !string.IsNullOrWhiteSpace(request.GatewayRef)
            ? request.GatewayRef.Trim()
            : $"FC-{order.OrderId}-{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}";

        var payment = new Payment
        {
            OrderId = order.OrderId,
            GatewayRef = gatewayRef,
            Method = isPaypal ? "PayPal (Sandbox)" : "Cash on Delivery",
            Amount = request.TotalAmount,
            Status = isPaypal ? PaymentStatus.Paid : PaymentStatus.Pending,
            PaidAt = isPaypal ? DateTime.UtcNow : null,
        };
        db.Payments.Add(payment);
        await db.SaveChangesAsync(cancellationToken);

        var smsLog = await notificationService.NotifyOrderStatusChangedAsync(order.OrderId, cancellationToken);

        return Created($"/api/orders/{order.OrderId}/receipt", new
        {
            orderId = order.OrderId,
            receiptNumber = $"FC-{order.OrderId:D5}",
            issuedAt = DateTime.UtcNow,
            status = order.Status.ToString(),
            paymentMethod = payment.Method,
            paymentStatus = payment.Status.ToString(),
            gatewayRef = payment.GatewayRef,
            customerName = customer.FullName,
            customerEmail = customer.Email,
            mobileNumber = customer.MobileNumber,
            addressLine = address.AddressLine,
            deliveryWindow = $"{slot.SlotDate:MMM dd, yyyy} · 10:00 AM – 12:00 PM",
            subtotal = request.Subtotal,
            deliveryFee = request.DeliveryFee,
            totalAmount = order.TotalAmount,
            smsStatus = smsLog?.Status.ToString() ?? "Skipped",
            items = (request.Items ?? []).Select(i => new
            {
                name = i.Name,
                quantity = i.Quantity,
                unitPrice = i.UnitPrice,
                lineTotal = i.UnitPrice * i.Quantity,
            }),
        });
    }

    /// <summary>Retrieves a saved order receipt for the order owner or an Administrator.</summary>
    [HttpGet("{orderId:int}/receipt")]
    public async Task<IActionResult> GetReceipt(int orderId, CancellationToken cancellationToken)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (!int.TryParse(sub, out var userId))
        {
            return Unauthorized();
        }

        var order = await db.Orders
            .AsNoTracking()
            .Include(o => o.Customer)
            .Include(o => o.Address)
            .Include(o => o.Slot)
            .Include(o => o.Payments)
            .Include(o => o.Notifications)
            .Include(o => o.Items)
                .ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(o => o.OrderId == orderId, cancellationToken);

        if (order is null)
        {
            return NotFound(new { message = "Receipt not found." });
        }

        var isAdmin = User.IsInRole(Roles.Administrator);
        if (order.CustomerId != userId && !isAdmin)
        {
            return Forbid();
        }

        var payment = order.Payments.OrderByDescending(p => p.PaymentId).FirstOrDefault();
        var sms = order.Notifications.OrderByDescending(n => n.NotificationId).FirstOrDefault();
        var itemsSubtotal = order.Items.Sum(i => i.LineTotal);

        return Ok(new
        {
            orderId = order.OrderId,
            receiptNumber = $"FC-{order.OrderId:D5}",
            issuedAt = payment?.PaidAt ?? DateTime.UtcNow,
            status = order.Status.ToString(),
            paymentMethod = payment?.Method ?? "Online Payment",
            paymentStatus = payment?.Status.ToString() ?? "Paid",
            gatewayRef = payment?.GatewayRef ?? $"FC-{order.OrderId:D5}",
            customerName = order.Customer.FullName,
            customerEmail = order.Customer.Email,
            mobileNumber = order.Customer.MobileNumber,
            addressLine = order.Address.AddressLine,
            deliveryWindow = $"{order.Slot.SlotDate:MMM dd, yyyy} · {order.Slot.StartTime:hh\\:mm tt} – {order.Slot.EndTime:hh\\:mm tt}",
            subtotal = itemsSubtotal > 0 ? itemsSubtotal : order.TotalAmount,
            deliveryFee = itemsSubtotal > 0 ? Math.Max(0, order.TotalAmount - itemsSubtotal) : 0m,
            totalAmount = order.TotalAmount,
            smsStatus = sms?.Status.ToString() ?? "Pending",
            items = order.Items.Select(i => new
            {
                name = i.Product.Name,
                quantity = i.Quantity,
                unitPrice = i.UnitPrice,
                lineTotal = i.LineTotal,
            }),
        });
    }

    /// <summary>Lists all orders for the Administrator dashboard.</summary>
    [HttpGet]
    [Authorize(Roles = Roles.Administrator)]
    public async Task<IActionResult> GetAllOrders(CancellationToken cancellationToken)
    {
        var orders = await db.Orders
            .AsNoTracking()
            .Include(o => o.Customer)
            .Include(o => o.Address)
            .OrderByDescending(o => o.OrderId)
            .Select(o => new
            {
                o.OrderId,
                CustomerName = o.Customer.FullName,
                MobileNumber = o.Customer.MobileNumber,
                AddressLine = o.Address.AddressLine,
                o.TotalAmount,
                Status = o.Status.ToString(),
            })
            .ToListAsync(cancellationToken);

        return Ok(orders);
    }
}
