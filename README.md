# Arkimed 🏥

> Patient-controlled medical records platform

## Stack

- **Backend**: Node.js + Express (ES Modules)
- **Database**: PostgreSQL (one per service)
- **Gateway**: nginx
- **Frontend**: React + Vite
- **Infra**: Docker + docker-compose

## Services

| Service | Port | Responsibility |
|---|---|---|
| auth-service | 3000 | Registration, login, JWT |
| patient-service | 3001 | Medical folder, records |
| doctor-service | 3002 | Doctor profiles, verification |
| access-service | 3003 | Access requests, approvals, log |
| admin-service | 3004 | Doctor verification queue |
| api-gateway | 80 | nginx reverse proxy |
| frontend | 5173 | React app |

## Running locally

```bash
docker-compose up --build
```

## API base URL

All requests go through the gateway on port 80:

```
http://localhost/auth/...
http://localhost/patients/...
http://localhost/doctors/...
http://localhost/access/...
http://localhost/admin/...
```

## Auth endpoints

| Method | URL | Description |
|---|---|---|
| POST | /auth/register | Register patient or doctor |
| POST | /auth/login | Login and get JWT token |
| GET | /auth/me | Get current user (token required) |
