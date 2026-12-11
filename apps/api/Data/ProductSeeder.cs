using System.Text.Json;

namespace Shop.Api.Data;

public static class ProductSeeder
{
    public static void Seed(ShopDbContext db, string path)
    {
        string json = File.ReadAllText(path);

        List<Product> products =
            JsonSerializer.Deserialize<List<Product>>(json)
            ?? throw new JsonException("Invalid products JSON.");

        HashSet<int> existingIds = db.Products
            .Select(product => product.Id)
            .ToHashSet();

        List<Product> newProducts = products
            .Where(product => !existingIds.Contains(product.Id))
            .ToList();

        if (newProducts.Count == 0)
        {
            return;
        }

        db.Products.AddRange(newProducts);
        db.SaveChanges();
    }
}