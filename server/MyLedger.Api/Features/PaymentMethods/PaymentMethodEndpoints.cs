using Microsoft.EntityFrameworkCore;
using MyLedger.Api.Data;
using MyLedger.Api.Data.Entities;

namespace MyLedger.Api.Features.PaymentMethods;

public record PaymentMethodDto(int Id, string Name, PaymentMethodType Type, int SortOrder);
public record CreatePaymentMethodRequest(string Name, PaymentMethodType Type);

public static class PaymentMethodEndpoints
{
    public static void MapPaymentMethodEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/payment-methods")
            .WithTags("PaymentMethods")
            .RequireAuthorization();

        group.MapGet("/", async (LedgerDbContext db) =>
        {
            var items = await db.PaymentMethods
                .OrderBy(p => p.SortOrder)
                .ThenBy(p => p.Id)
                .Select(p => new PaymentMethodDto(p.Id, p.Name, p.Type, p.SortOrder))
                .ToListAsync();

            return Results.Ok(items);
        });

        group.MapPost("/", async (CreatePaymentMethodRequest req, LedgerDbContext db) =>
        {
            var name = req.Name.Trim();
            if (string.IsNullOrWhiteSpace(name))
            {
                return Results.BadRequest(new { message = "결제수단 이름을 입력해 주세요." });
            }

            var maxOrder = await db.PaymentMethods
                .Select(p => (int?)p.SortOrder)
                .MaxAsync() ?? 0;

            var pm = new PaymentMethod
            {
                Name = name,
                Type = req.Type,
                SortOrder = maxOrder + 1
            };

            db.PaymentMethods.Add(pm);
            await db.SaveChangesAsync();

            return Results.Created(
                $"/api/payment-methods/{pm.Id}",
                new PaymentMethodDto(pm.Id, pm.Name, pm.Type, pm.SortOrder));
        });

        group.MapDelete("/{id:int}", async (int id, LedgerDbContext db) =>
        {
            var pm = await db.PaymentMethods.FindAsync(id);
            if (pm is null)
            {
                return Results.NotFound();
            }

            var inUse = await db.Transactions.AnyAsync(t => t.PaymentMethodId == id);
            if (inUse)
            {
                return Results.Conflict(new { message = "해당 결제수단을 사용하는 내역이 있어 삭제할 수 없습니다." });
            }

            db.PaymentMethods.Remove(pm);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
