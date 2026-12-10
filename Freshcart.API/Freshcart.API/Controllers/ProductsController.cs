using FreshCart.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreshCart.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var products = await db.Products
            .Select(p => new 
            { 
                p.ProductId, 
                p.Name, 
                Price = p.UnitPrice, 
                UnitLabel = p.Unit, 
                InStock = p.StockQty > 0 
            })
            .ToListAsync();
        return Ok(products);
    }
}
