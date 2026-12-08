using System.Security.Cryptography;
using System.Text;
using FreshCart.Api.Auth;
using FreshCart.Api.Data;
using FreshCart.Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Default");
if (string.IsNullOrWhiteSpace(connectionString))
{
    if (EF.IsDesignTime)
    {
        // Allows `dotnet ef migrations add` to scaffold migrations before local secrets are set.
        connectionString = "Host=localhost;Database=freshcart_design";
    }
    else
    {
        throw new InvalidOperationException(
            "ConnectionStrings:Default is not configured. Set it via `dotnet user-secrets` or environment variables.");
    }
}

var jwtKey = builder.Configuration["Jwt:Key"];
var usedEphemeralJwtKey = false;
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    if (!builder.Environment.IsDevelopment() && !EF.IsDesignTime)
    {
        throw new InvalidOperationException(
            "Jwt:Key must be configured and at least 32 characters long.");
    }

    // Ephemeral in-memory 256-bit key for local dev / EF design-time when Jwt:Key isn't saved in user-secrets yet.
    jwtKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
    usedEphemeralJwtKey = true;
}

var jwtSettings = new JwtSettings
{
    Key = jwtKey,
    Issuer = builder.Configuration["Jwt:Issuer"] ?? "FreshCart.Api",
    Audience = builder.Configuration["Jwt:Audience"] ?? "FreshCart.Client",
};

builder.Services.AddSingleton(jwtSettings);
builder.Services.AddSingleton<JwtTokenService>();
builder.Services.AddScoped<IPasswordHasher<AppUser>, PasswordHasher<AppUser>>();

builder.Services.AddDbContext<AppDbContext>(options => options
    .UseNpgsql(
        connectionString,
        npgsql => npgsql.UseNetTopologySuite()) // PostGIS geometry for delivery zones
    .UseSnakeCaseNamingConvention());           // order_item_id, stock_qty ... as in the ERD

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddOpenApi();

var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Key));

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = signingKey,
            ValidateIssuer = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtSettings.Audience,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddScoped<IClaimsTransformation, DbRoleClaimsTransformation>();

// Only needed if the React app calls the API directly instead of through the Vite proxy.
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

if (usedEphemeralJwtKey)
{
    app.Logger.LogInformation(
        "Using an ephemeral development JWT key. Set `Jwt:Key` (32+ chars) in user-secrets to persist sessions across backend restarts.");
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
