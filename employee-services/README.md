# Employee services: developer handover

Node.js 22.9+ and MySQL 8. Two independent services, one database each.

| Service | Local port | Routes |
|---|---|---|
| auth-service | 3001 | POST /api/auth/login |
| employee-service | 3002 | GET, POST /api/employees and GET, PUT, DELETE /api/employees/:id |

Both expose /live (process), /health (database) and /metrics (Prometheus).
Employee routes need the header `Authorization: Bearer <token>`.

## Database

    CREATE DATABASE auth_db;
    CREATE DATABASE employee_db;
    CREATE USER 'auth'@'%' IDENTIFIED BY 'your_password';
    CREATE USER 'employee'@'%' IDENTIFIED BY 'your_password';
    GRANT ALL ON auth_db.* TO 'auth'@'%';
    GRANT ALL ON employee_db.* TO 'employee'@'%';

## Run (inside each service folder)

    cp .env.example .env    # fill in the values
    npm install
    npm test
    npm run migrate
    npm start

## Deployment notes
- Configuration comes from environment variables (see .env.example).
- Run migrate once per release, before starting the service.
- Route /api/auth to auth-service and /api/employees to employee-service.
- Do not expose /metrics publicly.
- Logs go to stdout. SIGTERM shuts down cleanly.
- Login rate limiting must be done at the gateway or ingress.
