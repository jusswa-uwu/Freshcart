using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/payments")]
[Authorize]
public class PaymentController(IConfiguration config) : ControllerBase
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
        var order = await response.Content.ReadFromJsonAsync<JsonElement>();

        return Ok(order);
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
}
