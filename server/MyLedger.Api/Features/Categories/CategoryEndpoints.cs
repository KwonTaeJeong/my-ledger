using Microsoft.EntityFrameworkCore;
using MyLedger.Api.Data;
using MyLedger.Api.Data.Entities;

namespace MyLedger.Api.Features.Categories;

public record CategoryDto(int Id, string Name, TransactionType Type, string Color, string Icon, int SortOrder);
public record CreateCategoryRequest(string Name, TransactionType Type, string Color, string Icon);

public static class CategoryEndpoints
{
    public static void MapCategoryEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/categories")
            .WithTags("Categories")
            .RequireAuthorization();

        group.MapGet("/", async (LedgerDbContext db) =>
        {
            var items = await db.Categories
                .OrderBy(c => c.Type)
                .ThenBy(c => c.SortOrder)
                .ThenBy(c => c.Id)
                .Select(c => new CategoryDto(c.Id, c.Name, c.Type, c.Color, c.Icon, c.SortOrder))
                .ToListAsync();

            return Results.Ok(items);
        });

        group.MapPost("/", async (CreateCategoryRequest req, LedgerDbContext db) =>
        {
            var name = req.Name.Trim();
            if (string.IsNullOrWhiteSpace(name))
            {
                return Results.BadRequest(new { message = "카테고리 이름을 입력해 주세요." });
            }

            var maxOrder = await db.Categories
                .Where(c => c.Type == req.Type)
                .Select(c => (int?)c.SortOrder)
                .MaxAsync() ?? 0;

            var category = new Category
            {
                Name = name,
                Type = req.Type,
                Color = string.IsNullOrWhiteSpace(req.Color) ? "#6366f1" : req.Color.Trim(),
                Icon = string.IsNullOrWhiteSpace(req.Icon) ? "tag" : req.Icon.Trim(),
                SortOrder = maxOrder + 1
            };

            db.Categories.Add(category);
            await db.SaveChangesAsync();

            return Results.Created(
                $"/api/categories/{category.Id}",
                new CategoryDto(category.Id, category.Name, category.Type, category.Color, category.Icon, category.SortOrder));
        });

        group.MapDelete("/{id:int}", async (int id, LedgerDbContext db) =>
        {
            var category = await db.Categories.FindAsync(id);
            if (category is null)
            {
                return Results.NotFound();
            }

            var inUse = await db.Transactions.AnyAsync(t => t.CategoryId == id);
            if (inUse)
            {
                return Results.Conflict(new { message = "해당 카테고리를 사용하는 내역이 있어 삭제할 수 없습니다." });
            }

            db.Categories.Remove(category);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
