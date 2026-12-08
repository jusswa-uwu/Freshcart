using FreshCart.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using System.Security.Claims;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/delivery")]
public class DeliveryController(AppDbContext db, ILogger<DeliveryController> logger) : ControllerBase
{
    [HttpGet("zones")]
    [AllowAnonymous]
    public async Task<IActionResult> GetZones(CancellationToken ct)
    {
        var zones = await db.DeliveryZones
            .Where(z => z.IsActive)
            .Select(z => new { z.ZoneId, z.Name, z.DeliveryFee })
            .ToListAsync(ct);
        return Ok(zones);
    }

    [HttpPost("verify-location")]
    [AllowAnonymous]
    public async Task<IActionResult> VerifyLocation([FromBody] LocationRequest request)
    {
        bool isInsideCebu = (request.Latitude >= 10.15 && request.Latitude <= 10.45 && 
                             request.Longitude >= 123.75 && request.Longitude <= 124.00);

        var zones = await db.DeliveryZones.ToListAsync();
        if (zones.Any()) {
            var point = new Point(request.Longitude, request.Latitude) { SRID = 4326 };
            var zone = zones.FirstOrDefault(z => z.Boundary != null && z.Boundary.Contains(point));
            if (zone != null)
                return Ok(new { inZone = true, zoneId = zone.ZoneId, zoneName = zone.Name, deliveryFee = zone.DeliveryFee });
        } 
        else if (isInsideCebu) {
            return Ok(new { inZone = true, zoneName = "Cebu City (General)", deliveryFee = 50.00 });
        }
        return Ok(new { inZone = false });
    }

    [HttpPost("save-address")]
    [Authorize]
    public async Task<IActionResult> SaveAddress([FromBody] SaveAddressRequest request)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (!int.TryParse(sub, out var userId)) return Unauthorized();

        var address = new Models.Address
        {
            UserId = userId,
            AddressLine = request.Address,
            Latitude = (decimal)request.Latitude,
            Longitude = (decimal)request.Longitude
        };

        db.Addresses.Add(address);
        await db.SaveChangesAsync();
        return Ok(new { addressId = address.AddressId });
    }

    public record LocationRequest(double Latitude, double Longitude);
    public record SaveAddressRequest(string Address, double Latitude, double Longitude);
}
