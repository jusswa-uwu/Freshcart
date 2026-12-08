namespace FreshCart.Api.Models;

public class Category
{
    public int CategoryId { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public bool IsActive { get; set; } = true;

    public List<Product> Products { get; set; } = [];
}

public class Product
{
    public int ProductId { get; set; }
    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;

    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public PricingType PricingType { get; set; } = PricingType.Fixed;

    /// <summary>Measurement unit displayed to shoppers, e.g. "kg", "pc", "pack" (SRS 5.B).</summary>
    public string Unit { get; set; } = "pc";

    public decimal UnitPrice { get; set; }
    public decimal StockQty { get; set; }
    public decimal ReorderLevel { get; set; }
    public string? ImageUrl { get; set; }
    public bool IsActive { get; set; } = true;

    public List<InventoryBatch> Batches { get; set; } = [];
    public List<OrderItem> OrderItems { get; set; } = [];
}

public class InventoryBatch
{
    public int BatchId { get; set; }
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public decimal Quantity { get; set; }
    public DateOnly? ExpiryDate { get; set; }
    public DateTime ReceivedAt { get; set; } = DateTime.UtcNow;
}
