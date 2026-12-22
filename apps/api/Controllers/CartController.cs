using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Shop.Api.Data;
using Npgsql;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/cart")]
[Authorize]
public sealed class CartController(ShopDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken cancellationToken)
    {
        var userId = User.FindFirst("sub")?.Value;

        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized();
        }

        var items = await (
            from item in db.CartItems
            where item.UserId == userId
            join product in db.Products on item.ProductId equals product.Id
            orderby product.Id
            select new
            {
                product.Id,
                product.Name,
                product.Price,
                item.Quantity
            }
        ).ToListAsync(cancellationToken);

        return Ok(new { items });
    }

    [HttpPost("merge")]
    public async Task<IActionResult> Merge(
    [FromBody] MergeCartItemsRequest request,
    CancellationToken cancellationToken)
    {
        var userId = User.FindFirst("sub")?.Value;
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized();
        }

        if (request.MergeId == Guid.Empty)
        {
            return BadRequest(new { message = "Укажи mergeId." });
        }

        if (request.Items.Any(item => item is null))
        {
            return BadRequest(new { message = "Позиции корзины не могут быть null." });
        }

        var items = request.Items.OrderBy(item => item.ProductId).ToArray();

        if (items.Select(item => item.ProductId).Distinct().Count() != items.Length)
        {
            return BadRequest(new { message = "Каждый товар укажи один раз." });
        }

        try
        {
            await using var transaction =
                await db.Database.BeginTransactionAsync(cancellationToken);

            var inserted = await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "CartMerges" ("UserId", "MergeId")
            VALUES ({userId}, {request.MergeId})
            ON CONFLICT ("UserId", "MergeId") DO NOTHING
            """, cancellationToken);

            if (inserted == 0)
            {
                return NoContent();
            }

            foreach (var item in items)
            {
                await db.Database.ExecuteSqlAsync($"""
                INSERT INTO "CartItems" ("UserId", "ProductId", "Quantity")
                SELECT {userId}, product."Id", {item.Quantity}
                FROM "Products" AS product
                WHERE product."Id" = {item.ProductId}
                FOR KEY SHARE OF product
                ON CONFLICT ("UserId", "ProductId") DO UPDATE
                SET "Quantity" = "CartItems"."Quantity" + EXCLUDED."Quantity"
                """, cancellationToken);
            }

            await transaction.CommitAsync(cancellationToken);
            return NoContent();
        }
        catch (PostgresException exception) when (
            exception.SqlState == PostgresErrorCodes.NumericValueOutOfRange)
        {
            return Conflict(new { message = "Превышено допустимое количество товара." });
        }
    }

    [HttpPut("items/{productId:int}")]
    public async Task<IActionResult> SetItemQuantity(
    [FromRoute] int productId,
    [FromBody] SetCartItemQuantityRequest request,
    CancellationToken cancellationToken)
    {
        var userId = User.FindFirst("sub")?.Value;

        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized();
        }

        try
        {
            await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "CartItems" ("UserId", "ProductId", "Quantity")
            VALUES ({userId}, {productId}, {request.Quantity})
            ON CONFLICT ("UserId", "ProductId")
            DO UPDATE SET "Quantity" = EXCLUDED."Quantity"
            """, cancellationToken);
        }
        catch (PostgresException exception) when (
            exception.SqlState == PostgresErrorCodes.ForeignKeyViolation &&
            exception.ConstraintName == "FK_CartItems_Products_ProductId")
        {
            return NotFound();
        }

        return NoContent();
    }

    [HttpDelete("items/{productId:int}")]
    public async Task<IActionResult> DeleteItem(
    [FromRoute] int productId,
    CancellationToken cancellationToken)
    {
        var userId = User.FindFirst("sub")?.Value;

        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized();
        }

        await db.CartItems
            .Where(item => item.UserId == userId && item.ProductId == productId)
            .ExecuteDeleteAsync(cancellationToken);

        return NoContent();
    }
}
