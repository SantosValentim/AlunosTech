# Multi-stage Dockerfile - AlunosTech Hub API

# Stage 1: Build
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY ["src/AlunosTech.Api/AlunosTech.Api.csproj", "AlunosTech.Api/"]
RUN dotnet restore "AlunosTech.Api/AlunosTech.Api.csproj"

COPY src/AlunosTech.Api/ AlunosTech.Api/
WORKDIR /src/AlunosTech.Api
RUN dotnet build "AlunosTech.Api.csproj" -c Release -o /app/build

# Stage 2: Publish
FROM build AS publish
RUN dotnet publish "AlunosTech.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Stage 3: Runtime (imagem menor e mais segura)
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app

# Usuário não-root (segurança)
RUN adduser --disabled-password --gecos "" appuser && chown -R appuser /app
USER appuser

COPY --from=publish /app/publish .

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:8080/health || exit 1

ENTRYPOINT ["dotnet", "AlunosTech.Api.dll"]
