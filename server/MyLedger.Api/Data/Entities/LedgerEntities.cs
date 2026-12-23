using System.Text.Json.Serialization;

namespace MyLedger.Api.Data.Entities;

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum TransactionType
{
    Expense = 0,
    Income = 1
}

[JsonConverter(typeof(JsonStringEnumConverter))]
public enum PaymentMethodType
{
    Card = 0,
    DebitCard = 1,
    Cash = 2,
    BankTransfer = 3
}

public class User
{
    public int Id { get; set; }
    public required string Username { get; set; }
    public required string PasswordHash { get; set; }
    public required string DisplayName { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Transaction> Transactions { get; set; } = [];
}

public class Category
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public TransactionType Type { get; set; }
    public string Color { get; set; } = "#6366f1";
    public string Icon { get; set; } = "tag";
    public int SortOrder { get; set; }

    public List<Transaction> Transactions { get; set; } = [];
}

public class PaymentMethod
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public PaymentMethodType Type { get; set; }
    public int SortOrder { get; set; }

    public List<Transaction> Transactions { get; set; } = [];
}

public class Transaction
{
    public int Id { get; set; }
    public decimal Amount { get; set; }
    public DateTime OccurredAt { get; set; }
    public TransactionType Type { get; set; }
    public string Memo { get; set; } = string.Empty;

    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;

    public int PaymentMethodId { get; set; }
    public PaymentMethod PaymentMethod { get; set; } = null!;

    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
