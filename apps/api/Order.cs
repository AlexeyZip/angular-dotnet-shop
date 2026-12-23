public sealed class Order
{
    public required string UserId { get; init; }
    public int OrderId { get; init; }
    public DateTimeOffset CreatedAtUtc { get; init; }

    public List<OrderItem> Items { get; } = [];
}