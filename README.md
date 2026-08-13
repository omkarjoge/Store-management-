# Store Rating Platform

A full-stack web application built with React on the frontend and Express on the backend, designed around three roles:

- System Administrator
- Normal User
- Store Owner

## Project structure

- `client/` — React application with role-based dashboards
- `server/` — Express API with authentication and role-based routes

## Local setup

1. In the `server` folder, copy `.env.example` to `.env` and update the PostgreSQL connection if needed.
2. Start PostgreSQL locally or via Docker Compose.
3. Install dependencies in both apps:
   - `cd client && npm install`
   - `cd server && npm install`
4. Start the backend:
   - `cd server && npm run dev`
5. Start the frontend:
   - `cd client && npm run dev -- --host 0.0.0.0`
6. Open the frontend URL shown in the terminal.

## Docker PostgreSQL

A Docker Compose file is included at the project root.

```bash
docker compose up -d
```

Then connect with:

```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/store_rating
```

## Demo credentials

- Admin: admin@storehub.com / Admin@123
- User: alice@example.com / Alice@123
- Store owner: owner@example.com / Owner@123

## Notes

- Backend validation enforces the name, email, address, and password requirements from the challenge.
- Sorting/filtering is implemented for the admin and user listing views.
- The API is ready for PostgreSQL via Sequelize and gracefully falls back to an in-memory demo dataset if no database is configured.
