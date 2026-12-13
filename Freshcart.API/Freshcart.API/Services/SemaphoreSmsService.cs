using System.Text.RegularExpressions;

namespace FreshCart.Api.Services;

public interface ISmsService
{
    Task<bool> SendSmsAsync(string mobileNumber, string message, CancellationToken cancellationToken = default);
}

/// <summary>
/// Sends SMS notifications through the Semaphore SMS Gateway API v4 (SRS Section 3 & 5.H).
/// Endpoint: POST https://api.semaphore.co/api/v4/messages
/// </summary>
public class SemaphoreSmsService(
    IHttpClientFactory httpClientFactory,
    IConfiguration config,
    ILogger<SemaphoreSmsService> logger) : ISmsService
{
    private const string SemaphoreMessagesUrl = "https://api.semaphore.co/api/v4/messages";

    public async Task<bool> SendSmsAsync(
        string mobileNumber,
        string message,
        CancellationToken cancellationToken = default)
    {
        var apiKey = config["Semaphore:ApiKey"]?.Trim();
        var senderName = config["Semaphore:SenderName"]?.Trim();

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            logger.LogWarning(
                "Semaphore:ApiKey is not configured. Set it via `dotnet user-secrets set \"Semaphore:ApiKey\" \"YOUR_KEY\"`.");
            return false;
        }

        var cleanNumber = Regex.Replace(mobileNumber ?? string.Empty, @"[\s-]", string.Empty);
        if (string.IsNullOrWhiteSpace(cleanNumber))
        {
            logger.LogWarning("Cannot send SMS: recipient mobile number is empty.");
            return false;
        }

        var fields = new List<KeyValuePair<string, string>>
        {
            new("apikey", apiKey),
            new("number", cleanNumber),
            new("message", message),
        };

        // Only include sendername when explicitly configured; unapproved custom sender names return 400 on Semaphore.
        if (!string.IsNullOrWhiteSpace(senderName))
        {
            fields.Add(new("sendername", senderName));
        }

        try
        {
            var client = httpClientFactory.CreateClient("Semaphore");
            using var content = new FormUrlEncodedContent(fields);
            using var response = await client.PostAsync(SemaphoreMessagesUrl, content, cancellationToken);
            var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

            if (response.IsSuccessStatusCode)
            {
                logger.LogInformation("Semaphore SMS sent successfully to {MobileNumber}.", cleanNumber);
                return true;
            }

            logger.LogError(
                "Semaphore SMS failed with HTTP {StatusCode} for {MobileNumber}: {Response}",
                (int)response.StatusCode,
                cleanNumber,
                responseBody);
            return false;
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Network or runtime error while sending Semaphore SMS to {MobileNumber}.", cleanNumber);
            return false;
        }
    }
}
