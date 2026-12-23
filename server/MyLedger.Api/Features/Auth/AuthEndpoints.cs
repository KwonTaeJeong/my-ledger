using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using MyLedger.Api.Data;
using MyLedger.Api.Data.Entities;

namespace MyLedger.Api.Features.Auth;

public record RegisterRequest(string Username, string Password, string DisplayName);
public record LoginRequest(string Username, string Password);
public record UserDto(int Id, string Username, string DisplayName);
public record AuthResponse(string Token, UserDto User);
public record AuthStatusResponse(bool HasUsers, bool AllowRegistration);

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth").WithTags("Auth");

        group.MapGet("/status", async (LedgerDbContext db, IConfiguration config) =>
        {
            var hasUsers = await db.Users.AnyAsync();
            var allowRegistration = !hasUsers || config.GetValue("Auth:AllowRegistration", true);
            return Results.Ok(new AuthStatusResponse(hasUsers, allowRegistration));
        }).AllowAnonymous();

        group.MapPost("/register", async (
            RegisterRequest req,
            LedgerDbContext db,
            IPasswordHasher<User> hasher,
            JwtTokenService tokenService,
            IConfiguration config) =>
        {
            var hasUsers = await db.Users.AnyAsync();
            var allowRegistration = !hasUsers || config.GetValue("Auth:AllowRegistration", true);
            if (!allowRegistration)
            {
                return Results.Forbid();
            }

            var username = req.Username.Trim().ToLowerInvariant();
            if (username.Length < 2 || req.Password.Length < 4)
            {
                return Results.BadRequest(new { message = "아이디는 2자 이상, 비밀번호는 4자 이상이어야 합니다." });
            }

            if (await db.Users.AnyAsync(u => u.Username == username))
            {
                return Results.Conflict(new { message = "이미 존재하는 아이디입니다." });
            }

            var user = new User
            {
                Username = username,
                DisplayName = string.IsNullOrWhiteSpace(req.DisplayName) ? username : req.DisplayName.Trim(),
                PasswordHash = string.Empty
            };
            user.PasswordHash = hasher.HashPassword(user, req.Password);

            db.Users.Add(user);
            await db.SaveChangesAsync();

            var token = tokenService.GenerateToken(user);
            return Results.Ok(new AuthResponse(token, new UserDto(user.Id, user.Username, user.DisplayName)));
        }).AllowAnonymous();

        group.MapPost("/login", async (
            LoginRequest req,
            LedgerDbContext db,
            IPasswordHasher<User> hasher,
            JwtTokenService tokenService) =>
        {
            var username = req.Username.Trim().ToLowerInvariant();
            var user = await db.Users.SingleOrDefaultAsync(u => u.Username == username);
            if (user is null)
            {
                return Results.Unauthorized();
            }

            var result = hasher.VerifyHashedPassword(user, user.PasswordHash, req.Password);
            if (result == PasswordVerificationResult.Failed)
            {
                return Results.Unauthorized();
            }

            var token = tokenService.GenerateToken(user);
            return Results.Ok(new AuthResponse(token, new UserDto(user.Id, user.Username, user.DisplayName)));
        }).AllowAnonymous();

        group.MapGet("/me", async (ClaimsPrincipal principal, LedgerDbContext db) =>
        {
            var userId = principal.GetUserId();
            var user = await db.Users.FindAsync(userId);
            return user is null
                ? Results.Unauthorized()
                : Results.Ok(new UserDto(user.Id, user.Username, user.DisplayName));
        }).RequireAuthorization();
    }

    public static int GetUserId(this ClaimsPrincipal principal)
    {
        var raw = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(raw, out var id) ? id : throw new UnauthorizedAccessException();
    }
}
