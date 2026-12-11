using System.ComponentModel.DataAnnotations;

namespace Shop.Api;

public sealed class CreateProductRequest
{
    [Required]
    [StringLength(200)]
    public string Name { get; init; } = "";

    [Required]
    public decimal? Price { get; init; }

    [Required]
    [StringLength(100)]
    public string Category { get; init; } = "";
}