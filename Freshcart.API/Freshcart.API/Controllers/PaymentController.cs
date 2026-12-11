using FreshCart.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/payments")]
[Authorize]
public class PaymentController(AppDbContext db, IConfiguration config) : ControllerBase
{
    private readonly string _clientId = config["PayPal:ClientId"] ?? throw new Exception("PayPal ClientId missing");
    private readonly string _clientSecret = config["PayPal:Secret"] ?? throw new Exception("PayPal Secret missing");

    [HttpPost("create-order")]
    public async Task<IActionResult> CreateOrder([FromBody] CheckoutRequest request)
    {
        var accessToken = await GetPayPalAccessToken();

        using var client = new HttpClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        
        var payload = new {
            intent = "CAPTURE",
            purchase_units = new[] { new { amount = new { currency_code = "PHP", value = request.Amount.ToString("F2") } } }
        };

        var response = await client.PostAsJsonAsync("https://api-m.sandbox.paypal.com/v2/checkout/orders", payload);
        
        if (!response.IsSuccessStatusCode) {
            var error = await response.Content.ReadAsStringAsync();
            return BadRequest(new { message = "PayPal order creation failed: " + error });
        }

        var order = await response.Content.ReadFromJsonAsync<JsonElement>();
        var orderId = order.GetProperty("id").GetString();

        return Ok(new { id = orderId });
    }

    [HttpPost("capture-order")]
    public async Task<IActionResult> CaptureOrder([FromBody] CaptureRequest request)
    {
        var accessToken = await GetPayPalAccessToken();
        using var client = new HttpClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        var response = await client.PostAsync($"https://api-m.sandbox.paypal.com/v2/checkout/orders/{request.OrderId}/capture", null);
        var result = await response.Content.ReadFromJsonAsync<JsonElement>();

        return Ok(result);
    }

    private async Task<string> GetPayPalAccessToken()
    {
        using var client = new HttpClient();
        var byteArray = Encoding.ASCII.GetBytes($"{_clientId}:{_clientSecret}");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(byteArray));

        var content = new FormUrlEncodedContent(new[] { new KeyValuePair<string, string>("grant_type", "client_credentials") });
        var response = await client.PostAsync("https://api-m.sandbox.paypal.com/v1/oauth2/token", content);
        var data = await response.Content.ReadFromJsonAsync<JsonElement>();
        
        return data.GetProperty("access_token").GetString() ?? throw new Exception("Failed to get PayPal token");
    }

    public record CheckoutRequest(decimal Amount);
    public record CaptureRequest(string OrderId);
}
