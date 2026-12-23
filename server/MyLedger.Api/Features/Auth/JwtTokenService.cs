using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using MyLedger.Api.Data.Entities;

namespace MyLedger.Api.Features.Auth;

public class JwtTokenService(IConfiguration config)
{
    public string GenerateToken(User user)
    {
        var secret = config["Jwt:SecretKey"]
            ?? throw new InvalidOperationException("Jwt:SecretKey is not configured.");
        var issuer = config["Jwt:Issuer"] ?? "MyLedger";
        var audience = config["Jwt:Audience"] ?? "MyLedgerClient";
        var expirationDays = int.TryParse(config["Jwt:ExpirationDays"], out var days) ? days : 14;

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim("displayName", user.DisplayName)
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddDays(expirationDays),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
