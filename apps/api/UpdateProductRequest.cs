using System.ComponentModel.DataAnnotations;

namespace Shop.Api;

public sealed class UpdateProductRequest
{
    [Required]
    [StringLength(200)]
    public string Name { get; init; } = "";

    [Required(ErrorMessage = "Please enter the price.")]
    public decimal? Price { get; init; }

    [Required]
    [StringLength(100)]
    public string Category { get; init; } = "";
}