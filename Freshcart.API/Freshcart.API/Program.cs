using FreshCart.Api.Auth;
using FreshCart.Api.Data;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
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

var projectId = builder.Configuration["Firebase:ProjectId"];
if (string.IsNullOrWhiteSpace(projectId) && !builder.Environment.IsDevelopment() && !EF.IsDesignTime)
{
    throw new InvalidOperationException("Set Firebase:ProjectId in configuration.");
}

builder.Services.AddDbContext<AppDbContext>(options => options
    .UseNpgsql(
        connectionString,
        npgsql => npgsql.UseNetTopologySuite()) // PostGIS geometry for delivery zones
    .UseSnakeCaseNamingConvention());           // order_item_id, stock_qty ... as in the ERD

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddOpenApi();

// Verify Firebase ID tokens. No Firebase Admin SDK or service-account key is needed for this:
// ASP.NET downloads Google's public signing keys from the authority automatically.
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Keep Firebase JWT claim names ("user_id", "email", etc.) intact instead of remapping to SOAP URIs.
        options.MapInboundClaims = false;

        if (!string.IsNullOrWhiteSpace(projectId))
        {
            options.Authority = $"https://securetoken.google.com/{projectId}";
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = $"https://securetoken.google.com/{projectId}",
                ValidateAudience = true,
                ValidAudience = projectId,
                ValidateLifetime = true,
            };
        }
    });

builder.Services.AddAuthorization();
builder.Services.AddScoped<IClaimsTransformation, DbRoleClaimsTransformation>();

// Only needed if the React app calls the API directly instead of through the Vite proxy.
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

if (string.IsNullOrWhiteSpace(projectId))
{
    app.Logger.LogWarning(
        "Firebase:ProjectId is not configured yet. Protected endpoints will reject tokens until it is set.");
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
