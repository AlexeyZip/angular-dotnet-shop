public sealed class CartItem
{
    public required string UserId { get; init; }
    public int ProductId { get; init; }
    public int Quantity { get; set; }
    public uint Version { get; set; }
}