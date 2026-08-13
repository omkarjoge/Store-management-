# Store Rating Platform API

This backend provides a role-based rating system with a PostgreSQL-ready Sequelize setup and an in-memory fallback for local development.

## Quick start

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to your PostgreSQL connection string.
3. Install dependencies:
   `npm install`
4. Start the server:
   `npm run dev`

## Default login accounts

- Admin: admin@storehub.com / Admin@123
- Normal user: alice@example.com / Alice@123
- Store owner: owner@example.com / Owner@123
