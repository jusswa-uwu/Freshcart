using NetTopologySuite.Geometries;

namespace FreshCart.Api.Models;

public class DeliveryZone
{
    public int ZoneId { get; set; }
    public string Name { get; set; } = "";
    /// <summary>Delivery area as a PostGIS polygon (SRID 4326, longitude/latitude).</summary>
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

    /// <summary>The zone this address falls in. Null when it is outside every zone.</summary>
    public int? ZoneId { get; set; }
    public DeliveryZone? Zone { get; set; }

    public string AddressLine { get; set; } = "";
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