using System.Net.Http.Json;
using FreshCart.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/payments")]
[Authorize]
public class PaymentController(AppDbContext db, IConfiguration config) : ControllerBase
{
    private readonly string _secretKey = config["PayMongo:SecretKey"] ?? throw new Exception("PayMongo key missing");

    [HttpPost("session")]
    public async Task<IActionResult> CreateCheckoutSession([FromBody] CheckoutRequest request)
    {
        // 1. Create PayMongo PaymentIntent
        using var client = new HttpClient();
        client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue(
            "Basic", Convert.ToBase64String(System.Text.Encoding.ASCII.GetBytes(_secretKey)));

        var payload = new
        {
            data = new
            {
                attributes = new
                {
                    amount = (int)(request.Amount * 100), // PayMongo uses cents
                    currency = "PHP",
                    payment_method_allowed = new[] { "card", "gcash", "paymaya" },
                    description = $"FreshCart Order #{request.OrderId}"
                }
            }
        };

        var response = await client.PostAsJsonAsync("https://api.paymongo.com/v1/payment_intents", payload);
        var result = await response.Content.ReadFromJsonAsync<dynamic>();

        // 2. Return the PayMongo client key/ID to the frontend
        return Ok(result);
    }

    public record CheckoutRequest(int OrderId, decimal Amount);
}
