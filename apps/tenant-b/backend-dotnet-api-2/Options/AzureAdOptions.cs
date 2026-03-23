namespace TenantB.Backend.Api2.Options;

public class AzureAdOptions
{
    public string Instance { get; set; } = "https://login.microsoftonline.com/";
    public string TenantId { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;
    public string[] AllowedTenantIds { get; set; } = Array.Empty<string>();
}
