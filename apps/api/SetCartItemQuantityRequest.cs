using System.ComponentModel.DataAnnotations;

namespace Shop.Api.Controllers;

public sealed class SetCartItemQuantityRequest
{
    [Range(1, int.MaxValue)]
    public int Quantity { get; init; }
}