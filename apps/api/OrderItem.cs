public class OrderItem
{
    public int OrderId { get; init; }
    public int ProductId { get; init; }
    public required string Name { get; init; }
    public decimal UnitPrice { get; init; }
    public int Quantity { get; init; }

}