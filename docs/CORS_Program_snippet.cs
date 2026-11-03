// Cole no Program.cs (após CreateBuilder) se o front estiver em outro domínio:
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.WithOrigins(
                "http://localhost:5173",
                "https://SEU-FRONT.azurestaticapps.net"
              )
              .AllowAnyHeader()
              .AllowAnyMethod());
});

// Depois de var app = builder.Build();
app.UseCors();
// UseCors deve vir antes de UseAuthentication / Map*
