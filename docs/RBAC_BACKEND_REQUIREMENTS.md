# RBAC backend integration requirements

## Scope and verification

This repository contains the React/Vite frontend. The backend source is in the
separate sibling project `rangsangnavaratri_website_backend`. API shapes below
describe what the frontend reads; the Roles and Permissions authorization
behavior is also verified against that sibling backend source.

Frontend checks only control what the UI renders and which routes it opens.
They cannot secure an API endpoint against a direct request.

## Role Manager 403 diagnosis

The frontend has two separate checks for the Roles screen:

1. `Sidebar.jsx` and `ProtectedRoute.jsx` allow the screen when the fresh
   profile has `read role`.
2. `Role.jsx` independently calls `getRolesApi({ page, limit, search })`, which
   sends `GET /roles` with query parameters. The shared Axios request
   interceptor adds `Authorization: Bearer <token>` when a token is in
   local storage.

The Role page displays the API error returned by this request; it does not
convert a missing permission into an API request or remove the token. Thus, if
the browser's Network panel shows this request received HTTP `403`, the denial
is at the backend endpoint/middleware layer, not the sidebar or route guard.
The backend root cause was confirmed in
`rangsangnavaratri_website_backend/routes/role.routes.js`: the router applied
`authorize("admin")` to every method. A Role Manager is a User whose account
type is `checker`; `protect` correctly loads that user's assigned `roleId` and
permissions, but `authorize("admin")` rejects the account before those
permissions can be checked. The frontend and backend permission identifiers
match: the frontend asks for `read role`, and the backend RBAC catalog defines
`read role`.

The backend route now checks `read role`, `create role`, `update role`, and
`delete role` independently, including bulk deletion. Admins retain access
through `authorize.requirePermission`; other users must have the matching
permission on their current database role. Permission-management routes use
the corresponding `read/create/update/delete permission` checks, so the
Permissions page and role-assignment UI are also permission-controlled.

## Observed frontend API contract

These are the shapes the current frontend reads:

| Request | Frontend expectation |
| --- | --- |
| `POST /auth/login` | The response body has top-level `user` and `token` fields. `authSlice` stores `response.user` and `response.token`. |
| `GET /auth/profile` | The response body has a `data` field containing the current profile. `authSlice` stores `response.data`. |
| `POST /users` and `PUT /users/:id` | The frontend sends `FormData`; its `role` field is the selected role ID. |
| `GET /users` | The response body has `data.users` and `data.pagination`. User rows are displayed from `roleName`, a populated `role.name`, or `role`; edit initialization also accepts `roleId`. |
| `GET /roles?page&limit&search` | `roleService.js` documents a top-level `roles` array. Each role has `_id`, `name`, and `permissions` with permission `_id` and `name`. |
| `POST /roles`, `PUT /roles/:id` | The frontend sends `{ name, permissions: [permissionId, ...] }`. |
| `GET /permissions?page&limit&search` | `permissionService.js` documents a top-level `permissions` array. |

The login response is no longer used to authorize pages. After login, the
frontend fetches `/auth/profile`; page access is based on that fresh profile.
On refresh and window focus, it fetches the profile again. While the profile
is loading or unavailable, permission-protected routes and sidebar links fail
closed.

## Required profile authorization data

`GET /auth/profile` must resolve the authenticated user's **current** assigned
role and its current permission names from the database (or an authorization
cache that is invalidated on role/permission changes). The frontend can read
permission names from any of these existing supported locations:

- `data.permissionNames`: string array, preferred.
- `data.roleId.permissions` or `data.role.permissions`: array of permission
  strings or permission objects containing `name`.
- `data.roleId.permissionNames` or `data.role.permissionNames`: string array.
- `data.permissions`: string array or permission objects containing `name`.

The profile must also include a role name in `roleName`, `roleId.name`,
`role.name`, or a string `role`/`roleId` value so the Profile screen can show
the assigned role instead of a legacy default such as `checker`.

These are accepted frontend data locations, **not claims about the current
backend response**. If `/auth/profile` returns only `role: "checker"` or a
role ID without permission names, the frontend cannot derive which permissions
belong to that role. The backend must populate the assigned role and
permissions, or include `permissionNames`.

`POST /auth/login` must continue to return the top-level `user` and `token`
fields used by the current Redux slice. Login may include role data, but
authorization must be re-read through `/auth/profile`; a permission list
embedded only in a long-lived JWT or local storage is insufficient.

## User and role persistence requirements

1. `POST /users` and `PUT /users/:id` must validate the submitted `role` ID
   against an existing role and persist the role relationship. A user must not
   be able to submit another user's permissions directly. The frontend now
   blocks saving when it cannot load a valid role option; it no longer
   substitutes the legacy `checker` role.
2. `GET /users` must return the actual assigned role name and role ID so the
   User list and edit form remain consistent.
3. Role create/update requests receive permission IDs. The backend must verify
   each permission ID and persist the relation; role read responses should
   populate those permissions with their names for the existing Role UI.
4. On every `/auth/profile` request, resolve the role's latest permission
   records. If a role is deleted or invalid, return no permissions and handle
   the account safely; do not silently elevate it to Admin or Checker.
5. Changing a user's role or a role's permissions must affect the next
   authorized API request and the next profile refresh. Invalidate any role
   or permission cache when either relationship changes.

## Required backend authorization middleware

Add backend middleware to every protected API route. The required order is:

1. Authenticate the bearer token; return `401` if missing, expired, or invalid.
2. Load the user's current role and permissions from trusted server-side data.
3. Authorize the route's required action; return `403` if the user lacks it.
4. Run request validation and the controller only after authorization.

Never accept a role, permission list, or Admin flag from a request body or
frontend state as authorization proof. Preserve the existing Admin policy, but
determine Admin status from the trusted server-side account/role record.

Use the permission names already consumed by the frontend:

| Resource/page | Read permission | Mutating action permissions |
| --- | --- | --- |
| Dashboard | `read dashboard` | None |
| Users | `read user` | `create user`, `update user`, `delete user` |
| Roles | `read role` | `create role`, `update role`, `delete role` |
| Permissions | `read permission` | `create permission`, `update permission`, `delete permission` |
| Events | `read event` | `create event`, `update event`, `delete event` |
| Ticket types | `read ticketType` | `create ticketType`, `update ticketType`, `delete ticketType` |
| Bookings | `read booking` | `create booking`, `update booking`, `delete booking` |
| Crew | `read crew` | `create crew`, `update crew`, `delete crew` |
| Crew categories | `read crewCategory` | `create crewCategory`, `update crewCategory`, `delete crewCategory` |
| Entry reports | `read entryReport` | No write action is defined by the current frontend |

The current frontend keeps Admin-only access for Admin management, Income, and
Expenses. Backend routes for those modules must enforce that same policy.
Apply `create booking` to CSV import as well as single booking creation.
Apply `update event` to event status changes. Treat export as a read operation
unless the product defines a separate export permission.

## API authorization checks

The frontend service files use these booking paths:

- `GET /bookings/get-all-bookings` requires `read booking`.
- `POST /bookings/create` requires `create booking`.
- `POST /bookings/import-csv` requires `create booking`.
- `GET /bookings/export` requires `read booking`.
- `DELETE /bookings/delete/:id` requires `delete booking`.

After implementing backend middleware, verify both an allowed token and a
token without the needed permission. Use a valid body for the authorized
create request:

```sh
curl -i "$API_BASE_URL/bookings/get-all-bookings" \
  -H "Authorization: Bearer $READ_BOOKING_TOKEN"

curl -i "$API_BASE_URL/bookings/create" \
  -H "Authorization: Bearer $READ_ONLY_BOOKING_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'
```

The first request should return `200` for a user with `read booking`; the
second should return `403` for a user without `create booking` (authorization
must run before payload validation). Repeat create/update/delete checks for
each protected module using that module's actual backend route definitions.
Check the sibling backend route definitions and verify each action against its
actual middleware and permission catalog.

## Current database findings and implementation notes

The inspected user/role assignments explain the reported landing-page behavior:

- Vishal is assigned `Ticket Manager`, whose current grants use the existing
  `ticketType` resource (`read/create/update/delete ticketType`). There is no
  `ticket` resource permission in the inspected database. The frontend now
  provides the Ticket Management landing page and gates ticket-type actions
  using those exact identifiers.
- Om is assigned `Event Manager` with `create/update/delete event`, but not
  `read event`. Event listing remains unavailable until an Admin explicitly
  grants `read event`; write permissions are not treated as read permissions.
- A newly created user without an assigned role receives no legacy Entry
  Report or QR grants by default. Existing users with no role retain their
  stored legacy permission mapping. If a user has a dangling role reference,
  cached legacy permissions do not continue granting access.

The backend resolves a user's role permissions from the database for each
protected request. `/auth/profile` and user profile updates return current role
and permission names, and the frontend refreshes the profile on login, page
refresh, and window focus. Event deletion continues to require the
`delete event` grant and re-verifies the current account's password; Admins
also continue to re-enter their account email.

Local verification: the frontend lint and production build complete
successfully (lint reports existing warnings), backend JavaScript syntax
checks pass, and `node --test test/rbac.test.js` passes its four RBAC cases.
These checks do not replace a live authenticated API test: no Vishal/Om login
credentials were used in this verification. The database findings above are
from the prior read-only role/user audit; no user or role grants were changed.
