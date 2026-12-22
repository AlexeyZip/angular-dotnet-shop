using System.ComponentModel.DataAnnotations;

namespace Shop.Api.Controllers;

public sealed class MergeCartItemsRequest
{
    public Guid MergeId { get; init; }

    [Required]
    [MinLength(1)]
    public List<MergeCartItemRequest> Items { get; init; } = [];
}

public sealed class MergeCartItemRequest
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; init; }

    [Range(1, int.MaxValue)]
    public int Quantity { get; init; }
}