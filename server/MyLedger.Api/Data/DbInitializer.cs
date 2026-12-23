using Microsoft.EntityFrameworkCore;
using MyLedger.Api.Data.Entities;

namespace MyLedger.Api.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<LedgerDbContext>();

        // Ensure SQLite directory exists before opening DB
        var connectionString = db.Database.GetConnectionString() ?? "";
        var dataSourcePrefix = "Data Source=";
        var idx = connectionString.IndexOf(dataSourcePrefix, StringComparison.OrdinalIgnoreCase);
        if (idx >= 0)
        {
            var pathPart = connectionString[(idx + dataSourcePrefix.Length)..].Split(';')[0].Trim();
            var dir = Path.GetDirectoryName(Path.GetFullPath(pathPart));
            if (!string.IsNullOrWhiteSpace(dir))
            {
                Directory.CreateDirectory(dir);
            }
        }

        await db.Database.EnsureCreatedAsync();

        // Enable WAL mode for better concurrent read/write performance on NAS storage
        await db.Database.ExecuteSqlRawAsync("PRAGMA journal_mode=WAL;");
        await db.Database.ExecuteSqlRawAsync("PRAGMA foreign_keys=ON;");

        if (!await db.Categories.AnyAsync())
        {
            db.Categories.AddRange(
                new Category { Name = "식비", Type = TransactionType.Expense, Color = "#f97316", Icon = "utensils", SortOrder = 1 },
                new Category { Name = "카페/간식", Type = TransactionType.Expense, Color = "#eab308", Icon = "coffee", SortOrder = 2 },
                new Category { Name = "교통", Type = TransactionType.Expense, Color = "#3b82f6", Icon = "bus", SortOrder = 3 },
                new Category { Name = "생활/마트", Type = TransactionType.Expense, Color = "#10b981", Icon = "shopping-cart", SortOrder = 4 },
                new Category { Name = "주거/통신", Type = TransactionType.Expense, Color = "#8b5cf6", Icon = "home", SortOrder = 5 },
                new Category { Name = "의료/건강", Type = TransactionType.Expense, Color = "#ef4444", Icon = "heart-pulse", SortOrder = 6 },
                new Category { Name = "쇼핑/여가", Type = TransactionType.Expense, Color = "#ec4899", Icon = "shopping-bag", SortOrder = 7 },
                new Category { Name = "기타 지출", Type = TransactionType.Expense, Color = "#64748b", Icon = "more-horizontal", SortOrder = 8 },
                new Category { Name = "급여", Type = TransactionType.Income, Color = "#22c55e", Icon = "wallet", SortOrder = 1 },
                new Category { Name = "부수입", Type = TransactionType.Income, Color = "#14b8a6", Icon = "coins", SortOrder = 2 },
                new Category { Name = "기타 수입", Type = TransactionType.Income, Color = "#06b6d4", Icon = "plus-circle", SortOrder = 3 }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.PaymentMethods.AnyAsync())
        {
            db.PaymentMethods.AddRange(
                new PaymentMethod { Name = "신용카드", Type = PaymentMethodType.Card, SortOrder = 1 },
                new PaymentMethod { Name = "체크카드", Type = PaymentMethodType.DebitCard, SortOrder = 2 },
                new PaymentMethod { Name = "계좌이체", Type = PaymentMethodType.BankTransfer, SortOrder = 3 },
                new PaymentMethod { Name = "현금", Type = PaymentMethodType.Cash, SortOrder = 4 }
            );
            await db.SaveChangesAsync();
        }
    }
}
