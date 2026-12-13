using System.Text;
using FreshCart.Api.Auth;
using FreshCart.Api.Data;
using FreshCart.Api.Models;
using FreshCart.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// 1. Register HTTP client & Notification Services (Semaphore SMS + Email)
builder.Services.AddHttpClient();
builder.Services.AddScoped<ISmsService, SemaphoreSmsService>();
builder.Services.AddScoped<IEmailService, GmailSmtpService>();
builder.Services.AddScoped<NotificationService>();

// 2. Configure DbContext
var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? "Host=localhost;Database=freshcart;Username=postgres;Password=password";

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite())
           .UseSnakeCaseNamingConvention());

// 3. Configure Auth
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? "a-very-long-and-secure-secret-key-for-development-must-be-32-chars";

builder.Services.AddSingleton(new JwtSettings
{
    Key = jwtKey,
    Issuer = "FreshCart.Api",
    Audience = "FreshCart.Client",
});
builder.Services.AddSingleton<JwtTokenService>();
builder.Services.AddScoped<IPasswordHasher<AppUser>, PasswordHasher<AppUser>>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateIssuer = true,
            ValidIssuer = "FreshCart.Api",
            ValidateAudience = true,
            ValidAudience = "FreshCart.Client",
            ValidateLifetime = true,
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddScoped<IClaimsTransformation, DbRoleClaimsTransformation>();
builder.Services.AddControllers().AddApplicationPart(typeof(Program).Assembly);

var app = builder.Build();

// Seed default Administrator account on startup if missing
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AppUser>>();

    db.Database.EnsureCreated();

    if (!db.Users.Any(u => u.Email == "admin@freshcart.com"))
    {
        var admin = new AppUser
        {
            FullName = "System Administrator",
            Email = "admin@freshcart.com",
            MobileNumber = "09170000000",
            Role = Roles.Administrator,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };
        admin.PasswordHash = hasher.HashPassword(admin, "Admin12345!");
        db.Users.Add(admin);
        db.SaveChanges();
    }
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
