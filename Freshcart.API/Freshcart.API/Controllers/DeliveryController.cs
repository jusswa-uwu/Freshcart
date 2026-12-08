using FreshCart.Api.Data;
using Microsoft.AspNetCore.Mvc;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DeliveryController(AppDbContext db) : ControllerBase
{
    [HttpGet("zones")]
    public IActionResult GetZones()
    {
        return Ok(new[] { new { ZoneId = 1, Name = "Test Zone", DeliveryFee = 50.00 } });
    }

    [HttpPost("verify-location")]
    public IActionResult VerifyLocation()
    {
        return Ok(new { inZone = true, zoneName = "Test Zone", deliveryFee = 50.00 });
    }
}
