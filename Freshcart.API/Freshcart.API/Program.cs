using FreshCart.Api.Auth;
using FreshCart.Api.Data;
using FreshCart.Api.Models;
using FreshCart.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// 1. Register Services explicitly using the full interface and implementation names
builder.Services.AddScoped<FreshCart.Api.Services.ISmsService, FreshCart.Api.Services.SemaphoreSmsService>();
builder.Services.AddScoped<FreshCart.Api.Services.IEmailService, FreshCart.Api.Services.GmailSmtpService>();
builder.Services.AddScoped<NotificationService>();

// 2. Configure DbContext
var connectionString = builder.Configuration.GetConnectionString("Default") 
    ?? "Host=localhost;Database=freshcart;Username=postgres;Password=password";

builder.Services.AddDbContext<AppDbContext>(options => 
    options.UseNpgsql(connectionString, npgsql => npgsql.UseNetTopologySuite())
           .UseSnakeCaseNamingConvention());

// 3. Configure Auth
var jwtKey = builder.Configuration["Jwt:Key"] ?? "a-very-long-and-secure-secret-key-for-development-must-be-32-chars";

builder.Services.AddSingleton(new JwtSettings 
{ 
    Key = jwtKey, 
    Issuer = builder.Configuration["Jwt:Issuer"] ?? "FreshCart.Api", 
    Audience = builder.Configuration["Jwt:Audience"] ?? "FreshCart.Client" 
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
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "FreshCart.Api",
            ValidateAudience = true,
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "FreshCart.Client",
            ValidateLifetime = true
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddControllers().AddApplicationPart(typeof(Program).Assembly);

var app = builder.Build();

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
