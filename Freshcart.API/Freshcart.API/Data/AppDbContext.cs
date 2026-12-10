using FreshCart.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Data;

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
        b.HasPostgresExtension("postgis");

        b.Entity<AppUser>(e =>
        {
            e.ToTable("users");
            e.HasKey(x => x.UserId);
            e.HasIndex(x => x.Email).IsUnique();
        });

        b.Entity<Category>(e =>
        {
            e.ToTable("categories");
            e.HasKey(x => x.CategoryId);
            e.HasData(
                new Category { CategoryId = 1, Name = "Vegetables", Description = "Garden-fresh" },
                new Category { CategoryId = 2, Name = "Fruits", Description = "Naturally sweet" },
                new Category { CategoryId = 3, Name = "Meat & poultry", Description = "Quality cuts" }
            );
        });

        b.Entity<Product>(e =>
        {
            e.ToTable("products");
            e.HasKey(x => x.ProductId);
            e.Property(x => x.UnitPrice).HasPrecision(12, 2);
            e.Property(x => x.StockQty).HasPrecision(12, 3);
            e.HasData(
                new Product { ProductId = 1, CategoryId = 1, Name = "Farm-fresh tomatoes", Unit = "kg", UnitPrice = 120.00m, StockQty = 50, PricingType = PricingType.Weight },
                new Product { ProductId = 2, CategoryId = 2, Name = "Sweet Lakatan bananas", Unit = "kg", UnitPrice = 95.00m, StockQty = 100, PricingType = PricingType.Weight },
                new Product { ProductId = 3, CategoryId = 3, Name = "Quality Chicken Breast", Unit = "kg", UnitPrice = 280.00m, StockQty = 30, PricingType = PricingType.Weight }
            );
        });

        b.Entity<Order>(e =>
        {
            e.ToTable("orders");
            e.HasKey(x => x.OrderId);
            e.HasOne(o => o.Customer).WithMany(u => u.OrdersPlaced).HasForeignKey(o => o.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(o => o.Picker).WithMany(u => u.OrdersPicked).HasForeignKey(o => o.PickerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(o => o.Rider).WithMany(u => u.OrdersDelivered).HasForeignKey(o => o.RiderId).OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<InventoryBatch>(e => { e.ToTable("inventory_batches"); e.HasKey(x => x.BatchId); });
        b.Entity<DeliveryZone>(e => { e.ToTable("delivery_zones"); e.HasKey(x => x.ZoneId); });
        b.Entity<Address>(e => { e.ToTable("addresses"); e.HasKey(x => x.AddressId); });
        b.Entity<DeliverySlot>(e => { e.ToTable("delivery_slots"); e.HasKey(x => x.SlotId); });
        b.Entity<OrderItem>(e => { e.ToTable("order_items"); e.HasKey(x => x.OrderItemId); });
        b.Entity<Payment>(e => { e.ToTable("payments"); e.HasKey(x => x.PaymentId); });
        b.Entity<Refund>(e => { e.ToTable("refunds"); e.HasKey(x => x.RefundId); });
        b.Entity<Notification>(e => { e.ToTable("notifications"); e.HasKey(x => x.NotificationId); });
    }
}
