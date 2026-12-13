public class Product
{
    public int Id { get; private set; }
    public string Name { get; private set; }
    public decimal Price { get; private set; }
    public string Category { get; private set; }

    public Product(int id, string name, decimal price, string category)
    {
        if (price < 0)
        {
            throw new ArgumentOutOfRangeException(
                nameof(price),
                "Price should be 0 or higher"
            );
        }
        Id = id;
        Name = name;
        Price = price;
        Category = category;
    }

    public void ChangePrice(decimal newPrice)
    {
        if (newPrice < 0)
        {
            throw new ArgumentOutOfRangeException(
                nameof(newPrice),
                "Price should be 0 or higher"
            );
        }

        Price = newPrice;
    }

    public void UpdateDetails(
    string name,
    decimal price,
    string category)
    {
        ChangePrice(price);

        Name = name;
        Category = category;

    }
}

