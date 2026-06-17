# Security Audit Report
Generated: 2026-06-14

## npm audit — apps/api

**Summary:** 6 moderate, 0 high, 0 critical

| Package | Severity | Issue | Action |
|---------|----------|-------|--------|
| `@hono/node-server` < 1.19.13 | Moderate | Middleware bypass via repeated slashes in `serveStatic` | Fix requires downgrade to Prisma 6 — skip for now, not used directly |
| `uuid` < 11.1.1 | Moderate | Missing buffer bounds check in v3/v5/v6 when `buf` provided | No fix available upstream; `bull` depends on it |

**Decision:** Both are in transitive dependencies (`@prisma/dev`, `bull`).
- `@hono/node-server`: `serveStatic` is not used in this project.
- `uuid`: `buf`-argument code path is not called by application code.
- Fix blocked by `prisma@6` downgrade (breaking change). Will revisit when `@prisma/dev` upgrades.

## Checklist

- [x] No high or critical vulnerabilities
- [x] No hardcoded secrets in source code
- [x] JWT secrets loaded from environment variables
- [x] Passwords hashed with argon2
- [x] Database credentials in `.env` (gitignored)
- [ ] Rate limiting — to be wired up in NestJS module
- [ ] CORS policy — to be configured in `main.ts`
- [ ] Helmet headers — to be added to `main.ts`

## npm audit — apps/web

**Summary:** 2 moderate, 0 high, 0 critical

| Package | Severity | Issue | Action |
|---------|----------|-------|--------|
| `postcss` < 8.5.10 | Moderate | XSS via unescaped `</style>` in CSS stringify output | Fix requires downgrade to Next.js 9 — not acceptable |

**Decision:** Transitive dependency of `next`. The vulnerable code path is in CSS build tooling (postcss stringify), not runtime. Not exploitable in production-served HTML. Will resolve when Next.js ships a patch.

## Next steps (post-MVP)

1. Add `helmet` to NestJS `main.ts`
2. Configure `@nestjs/throttler` rate limiting
3. Add CORS whitelist in production config
4. Run OWASP ZAP scan against staging environment
5. Monitor `@prisma/dev` for upstream fix of `@hono/node-server`
