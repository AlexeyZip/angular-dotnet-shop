using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Shop.Api.Data;
using Microsoft.AspNetCore.Authorization;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly ShopDbContext _db;

    public ProductsController(ShopDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetProducts(
    [FromQuery] string? search = null,
    [FromQuery] decimal? maxPrice = null,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 10,
    CancellationToken cancellationToken = default)
    {
        if (page < 1 || pageSize < 1)
        {
            return BadRequest("page и pageSize должны быть не меньше 1.");
        }

        IQueryable<Product> query = _db.Products.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            string escapedSearch = search
                .Replace("\\", "\\\\")
                .Replace("%", "\\%")
                .Replace("_", "\\_");

            string pattern = $"%{escapedSearch}%";

            query = query.Where(product =>
                EF.Functions.ILike(product.Name, pattern, "\\"));
        }

        if (maxPrice.HasValue)
        {
            query = query.Where(product =>
                product.Price <= maxPrice.Value);
        }

        Console.WriteLine(query.ToQueryString());

        int totalCount = await query.CountAsync(cancellationToken);

        long offset = (page - 1L) * pageSize;
        List<Product> items = [];

        if (offset < totalCount)
        {
            items = await query
                .OrderBy(product => product.Price)
                .ThenBy(product => product.Id)
                .Skip((int)offset)
                .Take(pageSize)
                .ToListAsync(cancellationToken);
        }

        return Ok(new { Items = items, TotalCount = totalCount, Page = page, PageSize = pageSize });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetProduct(
    [FromRoute] int id,
    CancellationToken cancellationToken)
    {
        Product? product = await _db.Products
            .AsNoTracking()
            .FirstOrDefaultAsync(
                product => product.Id == id,
                cancellationToken);

        if (product is null)
        {
            return NotFound();
        }

        return Ok(product);
    }

    [Authorize(Roles = "shop-admin")]
    [HttpPost]
    public async Task<IActionResult> CreateProduct(
    [FromBody] CreateProductRequest request,
    CancellationToken cancellationToken)
    {
        if (request.Price is null || request.Price < 0m)
        {
            ModelState.AddModelError(
                nameof(request.Price),
                "Цена должна быть не меньше нуля.");

            return ValidationProblem(ModelState);
        }

        decimal price = request.Price.Value;

        if (price >= 10000000000000000m || decimal.Round(price, 2) != price)
        {
            ModelState.AddModelError(
                nameof(request.Price),
                "Цена должна соответствовать формату numeric(18,2).");

            return ValidationProblem(ModelState);
        }

        var product = new Product(
            id: 0,
            name: request.Name.Trim(),
            price: price,
            category: request.Category.Trim());

        _db.Products.Add(product);

        await _db.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetProduct),
            new { id = product.Id },
            product);
    }

    [Authorize(Roles = "shop-admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateProduct(
     [FromRoute] int id,
     [FromBody] UpdateProductRequest request,
     CancellationToken cancellationToken)
    {

        Product? product = await _db.Products
            .FirstOrDefaultAsync(
                product => product.Id == id,
                cancellationToken);

        if (product is null)
        {
            return NotFound();
        }

        if (request.Price is null || request.Price < 0m)
        {
            ModelState.AddModelError(
                nameof(request.Price),
                "Цена должна быть не меньше нуля.");

            return ValidationProblem(ModelState);
        }

        decimal price = request.Price.Value;

        if (price >= 10000000000000000m || decimal.Round(price, 2) != price)
        {
            ModelState.AddModelError(
                nameof(request.Price),
                "Цена должна соответствовать формату numeric(18,2).");

            return ValidationProblem(ModelState);
        }

        product.UpdateDetails(request.Name, request.Price.Value, request.Category);

        await _db.SaveChangesAsync(cancellationToken);

        return Ok(product);
    }

    [Authorize(Roles = "shop-admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteProduct(
    [FromRoute] int id,
    CancellationToken cancellationToken)
    {
        Product? product = await _db.Products
            .FirstOrDefaultAsync(
                product => product.Id == id,
                cancellationToken);

        if (product is null)
        {
            return NotFound();
        }

        _db.Products.Remove(product);
        await _db.SaveChangesAsync(cancellationToken);

        return NoContent();
    }
}