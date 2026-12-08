using FreshCart.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Data;

/// <summary>
/// The 12 entities of the SRS ERD (section 5.1). Table and column names are snake_case,
/// as in the ERD (UseSnakeCaseNamingConvention in Program.cs).
/// </summary>
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<InventoryBatch> InventoryBatches => Set<InventoryBatch>();
    public DbSet<DeliveryZone> DeliveryZones => Set<DeliveryZone>();
    public DbSet<Address> Addresses => Set<Address>();
    public DbSet<DeliverySlot> DeliverySlots => Set<DeliverySlot>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Refund> Refunds => Set<Refund>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        // Needed for DeliveryZone.Boundary. PostGIS must be installed on the PostgreSQL server.
        b.HasPostgresExtension("postgis");

        // ---------- User ----------
        b.Entity<AppUser>(e =>
        {
            e.ToTable("users");
            e.HasKey(x => x.UserId);
            e.HasIndex(x => x.FirebaseUid).IsUnique();
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.FirebaseUid).HasMaxLength(128);
            e.Property(x => x.FullName).HasMaxLength(120);
            e.Property(x => x.Email).HasMaxLength(256);
            e.Property(x => x.MobileNumber).HasMaxLength(16);
            e.Property(x => x.Role).HasMaxLength(20);
        });

        // ---------- Category (SRS FR-010: at least eight categories) ----------
        b.Entity<Category>(e =>
        {
            e.ToTable("categories");
            e.HasKey(x => x.CategoryId);
            e.Property(x => x.Name).HasMaxLength(80);
            e.Property(x => x.Description).HasMaxLength(300);
            e.HasIndex(x => x.Name).IsUnique();

            e.HasData(
                new Category { CategoryId = 1, Name = "Vegetables", Description = "Garden-fresh" },
                new Category { CategoryId = 2, Name = "Fruits", Description = "Naturally sweet" },
                new Category { CategoryId = 3, Name = "Meat & poultry", Description = "Quality cuts" },
                new Category { CategoryId = 4, Name = "Seafood", Description = "Fresh catches" },
                new Category { CategoryId = 5, Name = "Dairy & eggs", Description = "Daily essentials" },
                new Category { CategoryId = 6, Name = "Rice & pantry", Description = "Cupboard staples" },
                new Category { CategoryId = 7, Name = "Bakery", Description = "Freshly baked" },
                new Category { CategoryId = 8, Name = "Household", Description = "Home essentials" });
        });

        // ---------- Product ----------
        b.Entity<Product>(e =>
        {
            e.ToTable("products", t =>
            {
                t.HasCheckConstraint("ck_products_unit_price", "unit_price >= 0");
                t.HasCheckConstraint("ck_products_stock_qty", "stock_qty >= 0");
                t.HasCheckConstraint("ck_products_reorder_level", "reorder_level >= 0");
            });
            e.HasKey(x => x.ProductId);
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(1000);
            e.Property(x => x.PricingType).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Unit).HasMaxLength(30);
            e.Property(x => x.UnitPrice).HasPrecision(12, 2);
            e.Property(x => x.StockQty).HasPrecision(12, 3);
            e.Property(x => x.ReorderLevel).HasPrecision(12, 3);
            e.Property(x => x.ImageUrl).HasMaxLength(500);
            e.HasIndex(x => x.Name); // keyword search (SO-1)
            e.HasIndex(x => x.CategoryId);
            e.HasOne(x => x.Category).WithMany(c => c.Products)
                .HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- InventoryBatch ----------
        b.Entity<InventoryBatch>(e =>
        {
            e.ToTable("inventory_batches", t =>
                t.HasCheckConstraint("ck_inventory_batches_quantity", "quantity >= 0"));
            e.HasKey(x => x.BatchId);
            e.Property(x => x.Quantity).HasPrecision(12, 3);
            e.HasIndex(x => new { x.ProductId, x.ExpiryDate });
            e.HasOne(x => x.Product).WithMany(p => p.Batches)
                .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- DeliveryZone ----------
        b.Entity<DeliveryZone>(e =>
        {
            e.ToTable("delivery_zones", t =>
                t.HasCheckConstraint("ck_delivery_zones_fee", "delivery_fee >= 0"));
            e.HasKey(x => x.ZoneId);
            e.Property(x => x.Name).HasMaxLength(100);
            e.Property(x => x.Boundary).HasColumnType("geometry(Polygon,4326)");
            e.Property(x => x.DeliveryFee).HasPrecision(10, 2);
            e.HasIndex(x => x.Boundary).HasMethod("gist"); // fast "is this point inside the zone?" checks
        });

        // ---------- Address ----------
        b.Entity<Address>(e =>
        {
            e.ToTable("addresses");
            e.HasKey(x => x.AddressId);
            e.Property(x => x.AddressLine).HasMaxLength(300);
            e.Property(x => x.Latitude).HasPrecision(9, 6);
            e.Property(x => x.Longitude).HasPrecision(9, 6);
            e.HasOne(x => x.User).WithMany(u => u.Addresses)
                .HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Zone).WithMany(z => z.Addresses)
                .HasForeignKey(x => x.ZoneId).OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- DeliverySlot ----------
        b.Entity<DeliverySlot>(e =>
        {
            e.ToTable("delivery_slots", t =>
            {
                t.HasCheckConstraint("ck_delivery_slots_max_orders", "max_orders > 0");
                t.HasCheckConstraint("ck_delivery_slots_times", "end_time > start_time");
            });
            e.HasKey(x => x.SlotId);
            e.HasIndex(x => new { x.SlotDate, x.StartTime, x.EndTime }).IsUnique();
        });

        // ---------- Order ----------
        b.Entity<Order>(e =>
        {
            e.ToTable("orders");
            e.HasKey(x => x.OrderId);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.SubstitutionPref).HasMaxLength(20);
            e.Property(x => x.TotalAmount).HasPrecision(12, 2);
            e.HasIndex(x => new { x.SlotId, x.Status });     // slot capacity checks (FR-032)
            e.HasIndex(x => new { x.CustomerId, x.Status }); // "my orders" (FR-051)
            e.HasOne(x => x.Customer).WithMany(u => u.OrdersPlaced)
                .HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Picker).WithMany(u => u.OrdersPicked)
                .HasForeignKey(x => x.PickerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Rider).WithMany(u => u.OrdersDelivered)
                .HasForeignKey(x => x.RiderId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Address).WithMany(a => a.Orders)
                .HasForeignKey(x => x.AddressId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Slot).WithMany(s => s.Orders)
                .HasForeignKey(x => x.SlotId).OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- OrderItem ----------
        b.Entity<OrderItem>(e =>
        {
            e.ToTable("order_items", t =>
                t.HasCheckConstraint("ck_order_items_quantity", "quantity > 0"));
            e.HasKey(x => x.OrderItemId);
            e.Property(x => x.ActualWeight).HasPrecision(8, 3);
            e.Property(x => x.UnitPrice).HasPrecision(12, 2);
            e.Property(x => x.LineTotal).HasPrecision(12, 2);
            e.HasOne(x => x.Order).WithMany(o => o.Items)
                .HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade); // items belong to their order
            e.HasOne(x => x.Product).WithMany(p => p.OrderItems)
                .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- Payment ----------
        b.Entity<Payment>(e =>
        {
            e.ToTable("payments");
            e.HasKey(x => x.PaymentId);
            e.Property(x => x.GatewayRef).HasMaxLength(100);
            e.Property(x => x.Method).HasMaxLength(30);
            e.Property(x => x.Amount).HasPrecision(12, 2);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(10);
            e.HasIndex(x => x.GatewayRef).IsUnique(); // a repeated webhook cannot create a second payment (NFR-019)
            e.HasOne(x => x.Order).WithMany(o => o.Payments)
                .HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- Refund ----------
        b.Entity<Refund>(e =>
        {
            e.ToTable("refunds", t =>
                t.HasCheckConstraint("ck_refunds_amount", "amount > 0"));
            e.HasKey(x => x.RefundId);
            e.Property(x => x.Amount).HasPrecision(12, 2);
            e.Property(x => x.Reason).HasMaxLength(300);
            e.HasOne(x => x.Payment).WithMany(p => p.Refunds)
                .HasForeignKey(x => x.PaymentId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.OrderItem).WithMany(i => i.Refunds)
                .HasForeignKey(x => x.OrderItemId).OnDelete(DeleteBehavior.Restrict);
        });

        // ---------- Notification ----------
        b.Entity<Notification>(e =>
        {
            e.ToTable("notifications");
            e.HasKey(x => x.NotificationId);
            e.Property(x => x.Channel).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Message).HasMaxLength(500);
            e.HasOne(x => x.Order).WithMany(o => o.Notifications)
                .HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
