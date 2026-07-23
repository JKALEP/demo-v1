# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

NestJS 11 + TypeScript REST API for scheduling maintenance supervisors ("supervisores") onto client sites ("sedes"). Domain code, comments, and DB column names are in Spanish. Data was originally modeled from Excel sheets (see `prisma/seed.ts`). Persistence is PostgreSQL via Prisma 6.

## Commands

```bash
npm install                    # install deps
npm run start:dev              # run with watch mode (port 3000)
npm run start:debug            # run with debugger + watch
npm run build                  # nest build -> dist/
npm run start:prod             # node dist/main (after build)
npm run lint                   # eslint --fix over {src,apps,libs,test}
npm run format                 # prettier --write src/ test/

npm test                       # jest (all *.spec.ts under src/)
npx jest src/app.controller.spec.ts   # run a single test file
npx jest -t "part of test name"       # run tests matching a name

# Prisma / database (requires DATABASE_URL env var, e.g. in a .env file)
npx prisma migrate dev         # apply/create migrations against dev DB
npx prisma generate            # regenerate the Prisma client
npx prisma db seed             # run prisma/seed.ts (via tsx) to load base data
npx prisma studio              # browse the DB
```

Note: the README is unmodified NestJS boilerplate — the `test:e2e` / `test:cov` scripts it mentions do **not** exist in `package.json`. There is no `.env.example`; `DATABASE_URL` must be supplied manually.

## Architecture

- **`src/main.ts`** — bootstrap. Registers a global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, and `transform` all enabled, so DTOs are strictly validated and unknown body fields are rejected. CORS is open (`app.enableCors()`). Listens on port 3000 (hardcoded).
- **`src/prisma/`** — `PrismaModule` is `@Global()`, so `PrismaService` is injectable anywhere without re-importing. `PrismaService` extends `PrismaClient` and wires `$connect`/`$disconnect` to Nest lifecycle hooks.
- **Feature modules** — each domain lives in its own folder (`src/asignaciones/`) with the standard Nest triad: `*.controller.ts` (routes + `ParseIntPipe` param coercion), `*.service.ts` (business logic + Prisma access), `*.module.ts`, and `dto/`. To add a feature, follow this same layout and register the module in `src/app.module.ts`.
- DTO validation uses `class-validator` decorators; `create-*.dto.ts` holds required fields, `update-*.dto.ts` extends it via `PartialType` from `@nestjs/mapped-types`.

### Key business rule

The core domain logic is `AsignacionesService.validarDisponibilidad` (`src/asignaciones/asignaciones.service.ts`). It enforces that a supervisor cannot have two assignments with overlapping date ranges (internally referenced as **CU-04**). Overlap is detected with the standard interval test `fechaInicio <= newFin AND fechaFin >= newInicio`. On `update`, the assignment being edited is excluded from the check via `idAExcluir`. Conflicts throw `ConflictException` (409); missing records throw `NotFoundException` (404).

## Data model (`prisma/schema.prisma`)

Prisma models use camelCase in code but map to snake_case tables/columns via `@map`/`@@map`. Core entities:
- **Supervisor**, **Sede** — catalog tables with `activo` flags and unique names.
- **Asignacion** — join of a supervisor + sede over a date range (`@db.Date`), with `tipoMantenimiento` (PREVENTIVO/CORRECTIVO) and `modalidad` (CONTRATO/POST_VENTA) enums, plus a free-form `estado` string defaulting to `"PROGRAMADO"`. Indexed on `[supervisorId, fechaInicio, fechaFin]` to support the overlap query.
- **ParametrosSistema** — single-row config table (`id` fixed to 1) holding pricing/timing parameters for the (not-yet-implemented) billing workflow.

After changing `schema.prisma`, run `npx prisma migrate dev` and `npx prisma generate`. Migrations are committed under `prisma/migrations/`.
