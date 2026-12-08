using System.Collections.Generic;
using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace FreshCart.Api.Services;

public interface ISmsService
{
    Task<bool> SendSmsAsync(string mobileNumber, string message);
}

public class SemaphoreSmsService(IConfiguration config, ILogger<SemaphoreSmsService> logger) : ISmsService
{
    private readonly string _apiKey = config["Semaphore:ApiKey"] ?? string.Empty;
    private readonly string _senderName = config["Semaphore:SenderName"] ?? "FreshCart";

    public async Task<bool> SendSmsAsync(string mobileNumber, string message)
    {
        if (string.IsNullOrEmpty(_apiKey))
        {
            logger.LogWarning("Semaphore API Key is missing. Skipping SMS.");
            return false;
        }

        using var client = new HttpClient();
        var parameters = new FormUrlEncodedContent(new[]
        {
            new KeyValuePair<string, string>("apikey", _apiKey),
            new KeyValuePair<string, string>("number", mobileNumber),
            new KeyValuePair<string, string>("message", message),
            new KeyValuePair<string, string>("sendername", _senderName)
        });

        try
        {
            var response = await client.PostAsync("https://api.semaphore.co/api/v4/messages", parameters);
            return response.IsSuccessStatusCode;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Exception sending SMS");
            return false;
        }
    }
}
