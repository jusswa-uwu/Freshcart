namespace FreshCart.Api.Models;

public record SmsRequest(string MobileNumber, string Message);

public interface ISmsService
{
    Task<bool> SendSmsAsync(string mobileNumber, string message);
}
