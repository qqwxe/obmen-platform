# Obmen Platform

Monorepo with React frontend and Express + Prisma backend for a currency exchange website.

## Stack
- Frontend: React + Vite + TypeScript + Three.js
- Backend: Express + TypeScript + Prisma
- Database: PostgreSQL

## Run
1. Copy `.env.example` to `.env` and update database credentials.
2. Install dependencies: `npm install`
3. Generate Prisma client: `npm run prisma:generate --workspace server`
4. Sync schema to PostgreSQL: `npm run prisma:migrate --workspace server`
5. Seed initial data: `npm run prisma:seed --workspace server`
6. Start backend: `npm run dev:server`
7. Start frontend: `npm run dev:client`

## Admin
Admin account is created through environment variables during seed.

## Notes
- Exchange rates are fetched from Rapira and adjusted by admin-defined percentage.
- Registration is optional. Guests can create orders, registered users can view history and save payment details.
- Admin dashboard includes moderation, payment methods management, turnover windows and internal user IDs.
