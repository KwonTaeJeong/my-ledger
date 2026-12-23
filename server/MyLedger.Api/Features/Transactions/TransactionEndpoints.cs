using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using MyLedger.Api.Data;
using MyLedger.Api.Data.Entities;
using MyLedger.Api.Features.Auth;

namespace MyLedger.Api.Features.Transactions;

public record TransactionDto(
    int Id,
    decimal Amount,
    DateTime OccurredAt,
    TransactionType Type,
    string Memo,
    int CategoryId,
    string CategoryName,
    string CategoryColor,
    int PaymentMethodId,
    string PaymentMethodName,
    string CreatedBy);

public record UpsertTransactionRequest(
    decimal Amount,
    DateTime OccurredAt,
    TransactionType Type,
    string Memo,
    int CategoryId,
    int PaymentMethodId);

public record CategoryBreakdownDto(
    int CategoryId,
    string CategoryName,
    string Color,
    decimal Amount,
    double Percentage);

public record MonthlySummaryDto(
    int Year,
    int Month,
    decimal TotalIncome,
    decimal TotalExpense,
    decimal Balance,
    int TransactionCount,
    List<CategoryBreakdownDto> ExpenseByCategory);

public static class TransactionEndpoints
{
    public static void MapTransactionEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/transactions")
            .WithTags("Transactions")
            .RequireAuthorization();

        group.MapGet("/", async (int? year, int? month, LedgerDbContext db) =>
        {
            var targetYear = year ?? DateTime.Now.Year;
            var targetMonth = month ?? DateTime.Now.Month;
            var start = new DateTime(targetYear, targetMonth, 1);
            var end = start.AddMonths(1);

            var items = await db.Transactions
                .AsNoTracking()
                .Where(t => t.OccurredAt >= start && t.OccurredAt < end)
                .OrderByDescending(t => t.OccurredAt)
                .ThenByDescending(t => t.Id)
                .Select(t => new TransactionDto(
                    t.Id,
                    t.Amount,
                    t.OccurredAt,
                    t.Type,
                    t.Memo,
                    t.CategoryId,
                    t.Category.Name,
                    t.Category.Color,
                    t.PaymentMethodId,
                    t.PaymentMethod.Name,
                    t.User.DisplayName))
                .ToListAsync();

            return Results.Ok(items);
        });

        group.MapGet("/summary", async (int? year, int? month, LedgerDbContext db) =>
        {
            var targetYear = year ?? DateTime.Now.Year;
            var targetMonth = month ?? DateTime.Now.Month;
            var start = new DateTime(targetYear, targetMonth, 1);
            var end = start.AddMonths(1);

            // Materialize rows before decimal aggregation (SQLite does not support native decimal SUM)
            var rows = await db.Transactions
                .AsNoTracking()
                .Where(t => t.OccurredAt >= start && t.OccurredAt < end)
                .Select(t => new
                {
                    t.Amount,
                    t.Type,
                    t.CategoryId,
                    CategoryName = t.Category.Name,
                    CategoryColor = t.Category.Color
                })
                .ToListAsync();

            var totalIncome = rows.Where(r => r.Type == TransactionType.Income).Sum(r => r.Amount);
            var totalExpense = rows.Where(r => r.Type == TransactionType.Expense).Sum(r => r.Amount);

            var breakdown = rows
                .Where(r => r.Type == TransactionType.Expense)
                .GroupBy(r => new { r.CategoryId, r.CategoryName, r.CategoryColor })
                .Select(g =>
                {
                    var sum = g.Sum(x => x.Amount);
                    var pct = totalExpense > 0 ? Math.Round((double)(sum / totalExpense * 100), 1) : 0;
                    return new CategoryBreakdownDto(g.Key.CategoryId, g.Key.CategoryName, g.Key.CategoryColor, sum, pct);
                })
                .OrderByDescending(b => b.Amount)
                .ToList();

            return Results.Ok(new MonthlySummaryDto(
                targetYear,
                targetMonth,
                totalIncome,
                totalExpense,
                totalIncome - totalExpense,
                rows.Count,
                breakdown));
        });

        group.MapPost("/", async (UpsertTransactionRequest req, ClaimsPrincipal principal, LedgerDbContext db) =>
        {
            if (req.Amount <= 0)
            {
                return Results.BadRequest(new { message = "금액은 0보다 커야 합니다." });
            }

            var category = await db.Categories.FindAsync(req.CategoryId);
            var pm = await db.PaymentMethods.FindAsync(req.PaymentMethodId);
            if (category is null || pm is null)
            {
                return Results.BadRequest(new { message = "유효하지 않은 카테고리 또는 결제수단입니다." });
            }

            var userId = principal.GetUserId();
            var user = await db.Users.FindAsync(userId);
            if (user is null)
            {
                return Results.Unauthorized();
            }

            var entity = new Transaction
            {
                Amount = req.Amount,
                OccurredAt = req.OccurredAt,
                Type = req.Type,
                Memo = req.Memo?.Trim() ?? string.Empty,
                CategoryId = req.CategoryId,
                PaymentMethodId = req.PaymentMethodId,
                UserId = userId
            };

            db.Transactions.Add(entity);
            await db.SaveChangesAsync();

            var dto = new TransactionDto(
                entity.Id,
                entity.Amount,
                entity.OccurredAt,
                entity.Type,
                entity.Memo,
                category.Id,
                category.Name,
                category.Color,
                pm.Id,
                pm.Name,
                user.DisplayName);

            return Results.Created($"/api/transactions/{entity.Id}", dto);
        });

        group.MapPut("/{id:int}", async (int id, UpsertTransactionRequest req, LedgerDbContext db) =>
        {
            if (req.Amount <= 0)
            {
                return Results.BadRequest(new { message = "금액은 0보다 커야 합니다." });
            }

            var entity = await db.Transactions
                .Include(t => t.User)
                .SingleOrDefaultAsync(t => t.Id == id);
            if (entity is null)
            {
                return Results.NotFound();
            }

            var category = await db.Categories.FindAsync(req.CategoryId);
            var pm = await db.PaymentMethods.FindAsync(req.PaymentMethodId);
            if (category is null || pm is null)
            {
                return Results.BadRequest(new { message = "유효하지 않은 카테고리 또는 결제수단입니다." });
            }

            entity.Amount = req.Amount;
            entity.OccurredAt = req.OccurredAt;
            entity.Type = req.Type;
            entity.Memo = req.Memo?.Trim() ?? string.Empty;
            entity.CategoryId = req.CategoryId;
            entity.PaymentMethodId = req.PaymentMethodId;

            await db.SaveChangesAsync();

            return Results.Ok(new TransactionDto(
                entity.Id,
                entity.Amount,
                entity.OccurredAt,
                entity.Type,
                entity.Memo,
                category.Id,
                category.Name,
                category.Color,
                pm.Id,
                pm.Name,
                entity.User.DisplayName));
        });

        group.MapDelete("/{id:int}", async (int id, LedgerDbContext db) =>
        {
            var entity = await db.Transactions.FindAsync(id);
            if (entity is null)
            {
                return Results.NotFound();
            }

            db.Transactions.Remove(entity);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
