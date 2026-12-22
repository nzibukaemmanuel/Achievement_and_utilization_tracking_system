# Run AUTS locally

Ports: frontend 4200, backend 8090, Postgres 5434, Kafka 9092, resource-service stub 5002.
Open the app at http://localhost:4200

## One-time setup

1. Frontend `src/environments/environment.ts` (revert before committing):
   graphqlUrl: 'http://localhost:8090/graphql'

2. Backend `.env` (gitignored):
   ALLOWED_ORIGINS=http://localhost:4200,http://127.0.0.1:4200,http://[::1]:4200

## Start (each in its own terminal, in this order)

Docker Desktop must be running first.

### 1. Database + Kafka
```powershell
cd C:\Users\Amalitech\Desktop\AUTS\achievement-utilization-tracking-backend
docker compose up -d postgres kafka
```

### 2. Stand-in resource service (country = Rwanda)
```powershell
cd C:\Users\Amalitech\Desktop\AUTS
$env:ORG_NAME="Amalitech Rwanda"; node rms-stub.js
```

### 3. Backend
```powershell
cd C:\Users\Amalitech\Desktop\AUTS\achievement-utilization-tracking-backend
./mvnw spring-boot:run
```
Health check: http://localhost:8090/actuator/health

### 4. Frontend
```powershell
cd C:\Users\Amalitech\Desktop\AUTS\achievement-utilization-tracking-frontend
yarn start
```

## Make yourself ADMIN (after your first login creates your user)
```powershell
docker exec auts-postgres-1 psql -U postgres -d auts_db -c "update users set role='ADMIN', role_assigned_at=now() where email='emmanuel.nzibuka@amalitech.com' returning id,email,role,country"
```
Then reload the app (or sign out and in).

## Stop
```powershell
cd C:\Users\Amalitech\Desktop\AUTS\achievement-utilization-tracking-backend
docker compose down
```
Ctrl+C the backend, stub and frontend terminals.

## Caveats
- The stub only returns an organization; employee/project sync from the real resource
  service will be empty. For real data set RESOURCE_MANAGEMENT_URL and RESOURCE_API_KEY
  in the backend .env and skip step 2.
- Login still uses the remote dev SSO.
