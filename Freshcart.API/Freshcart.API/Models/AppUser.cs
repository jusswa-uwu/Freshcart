namespace FreshCart.Api.Models;

public static class Roles
{
    public const string Customer = "Customer";
    public const string Administrator = "Administrator";
    public const string Picker = "Picker";
    public const string Rider = "Rider";
}

/// <summary>
/// The User entity from the SRS ERD (table "users").
/// Passwords are stored strictly as salted PBKDF2 hashes (never plain text).
/// </summary>
public class AppUser
{
    public int UserId { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string MobileNumber { get; set; } = "";
    public string Role { get; set; } = Roles.Customer;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Address> Addresses { get; set; } = [];
    public List<Order> OrdersPlaced { get; set; } = [];
    public List<Order> OrdersPicked { get; set; } = [];
    public List<Order> OrdersDelivered { get; set; } = [];
}
