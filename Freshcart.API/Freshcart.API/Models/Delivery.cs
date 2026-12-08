using NetTopologySuite.Geometries;
using FreshCart.Api.Models;

namespace FreshCart.Api.Models;

public class DeliveryZone
{
    public int ZoneId { get; set; }
    public string Name { get; set; } = string.Empty;
    public Polygon Boundary { get; set; } = null!;
    public decimal DeliveryFee { get; set; }
    public bool IsActive { get; set; } = true;
    public List<Address> Addresses { get; set; } = [];
}

public class Address
{
    public int AddressId { get; set; }
    public int UserId { get; set; }
    public AppUser User { get; set; } = null!;
    public int? ZoneId { get; set; }
    public DeliveryZone? Zone { get; set; }
    public string AddressLine { get; set; } = string.Empty;
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
    public List<Order> Orders { get; set; } = [];
}

public class DeliverySlot
{
    public int SlotId { get; set; }
    public DateOnly SlotDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public int MaxOrders { get; set; }
    public List<Order> Orders { get; set; } = [];
}
