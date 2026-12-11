using Microsoft.EntityFrameworkCore;
using Shop.Api.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

string connectionString = builder.Configuration
    .GetConnectionString("ShopDb")
    ?? throw new InvalidOperationException(
        "ShopDb connection string is missing.");

builder.Services.AddDbContext<ShopDbContext>(options =>
{
    options.UseNpgsql(connectionString);

    if (builder.Environment.IsDevelopment())
    {
        string seedPath = Path.Combine(
            builder.Environment.ContentRootPath,
            "products.json");

        options.UseSeeding((context, _) =>
        {
            ProductSeeder.Seed(
                (ShopDbContext)context,
                seedPath);
        });
    }
});

var app = builder.Build();

app.MapControllers();

app.Run();