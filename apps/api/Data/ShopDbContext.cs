using Microsoft.EntityFrameworkCore;

namespace Shop.Api.Data;

public class ShopDbContext : DbContext
{
    public ShopDbContext(DbContextOptions<ShopDbContext> options)
        : base(options)
    {
    }

    public DbSet<Product> Products => Set<Product>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<CartMerge> CartMerges => Set<CartMerge>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Product>(entity =>
        {
            entity.ToTable("Products");

            entity.HasKey(product => product.Id);

            entity.Property(product => product.Id)
                .UseIdentityByDefaultColumn();

            entity.Property(product => product.Name)
                .IsRequired()
                .HasMaxLength(200);

            entity.Property(product => product.Price)
                .HasPrecision(18, 2);

            entity.Property(product => product.Category)
                .IsRequired()
                .HasMaxLength(100);
        });

        modelBuilder.Entity<CartItem>(entity =>
        {
            entity.HasKey(item => new { item.UserId, item.ProductId });

            entity.Property(item => item.Version)
                .IsRowVersion();

            entity.HasOne<Product>()
                .WithMany()
                .HasForeignKey(item => item.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CartMerge>(entity =>
        {
            entity.HasKey(merge => new { merge.UserId, merge.MergeId });
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasMany(order => order.Items)
            .WithOne()
            .HasForeignKey(item => item.OrderId);
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.HasKey(item => new { item.OrderId, item.ProductId });

            entity.Property(product => product.UnitPrice)
                .HasPrecision(18, 2);
        });
    }
}