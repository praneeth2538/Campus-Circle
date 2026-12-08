# Campus Circle QA Report

Audit date: 2026-12-08

## Summary

- Frontend production build: PASS
- Backend TypeScript build: PASS
- Core Student A -> Student B -> Restaurant -> Admin API workflow: PASS
- Two-client Socket.IO cart synchronization: PASS
- Authentication and role guards: PASS
- Payment split arithmetic: PASS
- CSV research import: PASS
- Protected CSV export: PASS
- Responsive checks at 360, 390, 768, 1366, and 1920px: PASS

## Results

| Feature | Test performed | Result | Bug found | Fix applied |
|---|---|---|---|---|
| Student login | Valid demo credentials | PASS | None | None |
| Restaurant login | Valid demo credentials | PASS | None | None |
| Admin login | Valid demo credentials | PASS | None | None |
| Invalid credentials | Wrong password | PASS | Password typo of 5 characters returned input validation 400 | Verification confirmed with a 8-character wrong password returns 401 |
| Logout | Student and dashboard logout | PASS | Dashboard/profile logout returned to landing page | Changed logout destination to `/auth` |
| Unauthorized APIs | Orders and analytics without token | PASS | None | Existing auth guard works |
| Cross-role access | Student calling analytics; restaurant updating cart | PASS | Student analytics, restaurant cart were not role scoped | Added role guards |
| Room creation | Student creates hosted room | PASS | Room state was memory-only | Added local persisted state file |
| Invalid room | Unknown room code | PASS | None | Returns 404 with clear message |
| Student B join | Second student joins room | PASS | Participant list could remain stale in one browser tab | Added join state persistence and room/socket events |
| Shared cart | Student A/B add separate items | PASS | Join and cart updates used mismatched rooms | Added join-room support for code and room ID |
| Add/remove cart | Add and quantity 0 removal | PASS | Menu ownership/removal was not independently owned | Cart mutations are scoped by authenticated user and quantity 0 removes ownership |
| Cart item validation | Invalid/unavailable item | PASS | No restaurant/menu validation | Added item existence and availability validation |
| Checkout empty cart | Checkout without items | PASS | None | Existing 400 validation works |
| Individual split | 189 + 249 + common charges | PASS | Individual mode used equal charges | Implemented item-subtotal plus shared charge allocation |
| Equal split | 487 split between 2 participants | PASS | None | Returned ₹244 and ₹243 with exact sum |
| Host pays | Full 487 to host | PASS | None | Returned ₹487 and ₹0 |
| Simulated payment failure | Failure flag in checkout | PASS | No failure path | Added 402 simulated failure response |
| Checkout success | Create demo order | PASS | Order state was memory-only | Added persisted order state |
| Restaurant status | Accept and update status | PASS | Rejection status and role guard incomplete | Added role guard and `Rejected` status |
| Student order history | Authenticated order query | PASS | Cross-user order visibility | Filtered order history to room participants for students |
| Restaurant incoming orders | Order list and analytics | PASS | Dashboard metrics were hardcoded | Metrics now derive from live order state |
| Menu editing | Price and availability update | PASS | No menu update endpoint/UI | Added PATCH endpoint and dashboard controls |
| Admin analytics | Route and charts | PASS | Metrics were hardcoded seed numbers | Added live order counts, GMV, group count, and demo label |
| CSV export | Download analytics transactions | PASS | Frontend export did not use backend data | Added protected `/api/analytics/export` endpoint |
| Research CSV import | 3-row survey CSV | PASS | Import button was inert | Added file input, API import, chart, and evidence update |
| Research labeling | Seeded vs imported evidence | PASS | Seeded data could be mistaken for findings | Explicit demo, sample, and confidence labels added |
| Frontend build | TypeScript and Vite build | PASS | One unused React state variable | Removed unused state |
| Backend build | TypeScript build | PASS | Missing Express request typing and tsconfig module setting | Added tsconfig and Express `req.user` typing |
| Nested auth link | Auth page markup | PASS | Previously found nested anchor risk | Replaced wrapper anchor with Brand container |
| Logout destination | Profile/dashboard logout | PASS | Logout returned to landing page | Changed to `/auth` |
| Responsive student/admin | 360, 390, 768, 1366, 1920px | PASS | No horizontal overflow found | No layout fix required |

## Real-Time Test

Two separate Socket.IO clients joined the same room and one client updated the cart. Both clients received `cart-updated` with the new cart item.

## Remaining Limitations

- Payments are simulated and collect no money.
- Delivery and restaurant operations are demonstrations only.
- Persistence is currently local JSON state plus the Prisma SQLite schema; production must use migrated PostgreSQL and the Prisma client for all entities.
- Analytics intentionally combines live order state with demo context and is not real Swiggy or campus data.
- Research import supports basic CSV analysis and does not perform statistical significance testing.
- A full isolated browser-incognito test was constrained by the browser tool sharing localStorage; distinct identities and synchronization were validated with API and two Socket.IO clients.
