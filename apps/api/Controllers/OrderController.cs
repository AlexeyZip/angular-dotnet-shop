using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Shop.Api.Data;
using Npgsql;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]

public sealed class OrderController(ShopDbContext db) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> CreateOrder(
        CancellationToken cancellationToken
    )
    {
        var userId = User.FindFirst("sub")?.Value;

        decimal totalPrice = 0;

        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized();
        }

        var CartItems = db.CartItems;

        var orderItems = await (
            from cartItem in CartItems
            where cartItem.UserId == userId
            join product in db.Products on cartItem.ProductId equals product.Id
            select new
            {
                cartItem,
                product.Name,
                product.Price
            }
        ).ToListAsync(cancellationToken);

        if (orderItems.Count == 0)
        {
            return Conflict(new { message = "Корзина не должна быть пустой" });
        }

        var order = new Order
        {
            UserId = userId,
            CreatedAtUtc = DateTimeOffset.UtcNow
        };

        foreach (var item in orderItems)
        {
            var orderItem = new OrderItem
            {
                ProductId = item.cartItem.ProductId,
                Name = item.Name,
                UnitPrice = item.Price,
                Quantity = item.cartItem.Quantity
            };
            order.Items.Add(orderItem);
            totalPrice += item.Price * item.cartItem.Quantity;
        }

        db.Orders.Add(order);
        var cartItemsToRemove = orderItems.Select(row => row.cartItem);
        db.CartItems.RemoveRange(cartItemsToRemove);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict(new { message = "The cart changed. Refresh it and try again" });
        }

        return StatusCode(201, new
        {
            orderId = order.OrderId,
            total = totalPrice
        });
    }
}