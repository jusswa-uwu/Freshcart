using System;
using System.Net;
using System.Net.Mail;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace FreshCart.Api.Services;

public interface IEmailService
{
    Task SendEmailAsync(string to, string subject, string body);
}

public class GmailSmtpService(IConfiguration config, ILogger<GmailSmtpService> logger) : IEmailService
{
    private readonly string _fromEmail = config["Gmail:Email"] ?? string.Empty;
    private readonly string _password = config["Gmail:Password"] ?? string.Empty;

    public async Task SendEmailAsync(string to, string subject, string body)
    {
        if (string.IsNullOrEmpty(_fromEmail) || string.IsNullOrEmpty(_password))
        {
            logger.LogWarning("Gmail credentials missing. Skipping email.");
            return;
        }

        var smtpClient = new SmtpClient("smtp.gmail.com")
        {
            Port = 587,
            Credentials = new NetworkCredential(_fromEmail, _password),
            EnableSsl = true,
        };

        var mailMessage = new MailMessage(_fromEmail, to, subject, body) { IsBodyHtml = true };

        try
        {
            await smtpClient.SendMailAsync(mailMessage);
            logger.LogInformation("Email sent to {To}", to);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to send email to {To}", to);
        }
    }
}
