# Accounts, profiles and admin: change notes

Covers roadmap phases 1–3 plus the sign-in and account window rework that followed.

## Sign-in

- Email and password accounts with sessions, guest accounts, and an email switch: sign-up, password reset and email changes show greyed out until `SMTP_URL` is set. Locally the dev outbox is opt-in with `DEV_EMAIL=on`.
- Email **sign-in** always works, so existing accounts can still log in when email sending is off.
- Discord (`DISCORD_LOGIN=on`), Battle.net (`BATTLENET_LOGIN=on`) and Steam (`STEAM_LOGIN=on`) sign-in. Discord uses `prompt=none` for returning users. Battle.net reuses the Blizzard guild-data app and imports WoW characters. Steam uses OpenID 2.0, verified with `check_authentication`, and takes the persona name from the `STEAM` key when set.
- Discord is a sign-in helper only. Role promotion from Discord is left for the Orbot phase.
- Two-step sign-in (TOTP, QR via `qrcode`, recovery codes) at `/login/two-step`.
- Login page: "Choose how to log in or sign up" with large tiles for Email, Discord, Battle.net, Steam and Club Penguin. Email opens the email form, which holds the sign-up link. Official logos from Simple Icons (CC0) in `static/images/`.

## Account window

- Tabs: Account, Profile, Security, Login methods.
- Account: email status, role, joined, link to your profile. The Admin dashboard and Log out row shows only on this tab.
- Profile: display name at the top, then games, Tribes name, GTA crew and visibility. Save is on the right.
- Security: two-step sign-in, signed-in devices, delete account.
- Login methods: shows "Your primary login is via …" and warns when it's the only one. A collapsible Email and password row (change or set password), then Discord, Battle.net and Steam with link and unlink.

## Profiles

- Every signed-up account has a profile at `/members/<handle>`, with the handle made from the display name. Disabled accounts are hidden.

## Admin

- Dashboard at `/admin/dashboard/<tab>`. `/admin` itself returns 404. Tabs (with icons): Analytics (default), Users, Audit log, Cache, Jobs, API settings, Pogotron, Site map.
- Roles: guest, member, officer, admin and owner. Only one owner, and it can't be set or removed on the site.
- Users: flat, sortable, paginated table with a stats row. The Primary sign-in column shows the service icon; green with "+N" when the account has more than one way in, white when it has only one.
- User page: edit name and email, role, reset 2FA, sign out devices, disable or enable, delete, edit profile, unlink Discord, Battle.net or Steam (an account's only sign-in can't be unlinked).
- Audit log of account and admin actions, kept for a year. The privacy page says so.
- Cache shown as a folder tree with paging and clear by key, folder or everything.
- Jobs: schedules, run history and Run now.
- API settings and Pogotron pages are read only for now.
- Shared admin style: `admin-section`, `admin-section-wide`, `admin-facts`, `admin-rows`, `admin-table` and the `AdminSectionTitle` component, documented in the style guide under "Admin pages". Active tabs get a background tint.

## Database

- Migrations 002–008: guest accounts, two-factor, profiles, owner role, disabled accounts, audit log, job runs.

## Known gaps

- The site can't tell whether an account started with email or a service, so anyone with a password shows Password as primary.
- The Club Penguin tile goes nowhere.
