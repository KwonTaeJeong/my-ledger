# Stage 1: Build React + TypeScript PWA client
FROM node:22-slim AS client-build
WORKDIR /src/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Build ASP.NET Core (.NET 10) API
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS server-build
WORKDIR /src/server
COPY server/MyLedger.Api/MyLedger.Api.csproj MyLedger.Api/
RUN dotnet restore MyLedger.Api/MyLedger.Api.csproj
COPY server/ ./
RUN dotnet publish MyLedger.Api/MyLedger.Api.csproj -c Release -o /app/publish --no-restore

# Stage 3: Runtime image (Single container hosting API + React SPA)
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
ENV TZ=Asia/Seoul

COPY --from=server-build /app/publish ./
COPY --from=client-build /src/client/dist ./wwwroot

RUN mkdir -p /app/data

EXPOSE 8080
ENTRYPOINT ["dotnet", "MyLedger.Api.dll"]
