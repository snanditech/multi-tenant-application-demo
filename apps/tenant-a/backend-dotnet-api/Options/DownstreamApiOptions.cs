namespace TenantA.Backend.Api.Options;

public class DownstreamApiOptions
{
    public string TokenEndpoint { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;
    public string Scope { get; set; } = string.Empty;
    public string BaseUrl { get; set; } = string.Empty;
}
