# Banan AI membership
The UI is published in account.html. Registration is disabled by default; no personal data is collected until a real backend is configured.

1. Create a dedicated Supabase project. Run account-schema.sql in its SQL editor. Enable email confirmations, email sign-in and magic-link templates. Set Site URL and redirect allowlist to https://mohammadbanan-svg.github.io/MBanan/account.html .
2. Set up a verified sending domain and custom SMTP for public signups, configure rate limits and abuse protection. Do not put SMTP credentials, database passwords, secret keys or service-role keys in GitHub.
3. In account-config.json set url to project HTTPS URL and publishableKey to sb_publishable_... (only public browser key). Set enabled true only after access policies are installed and verified.
4. Sign in with the owner's email, confirm it, and use the SQL editor to assign the exact verified auth.users UUID super_admin in member_roles. Other admin roles can only be assigned by the database owner. Profile kind (engineer/student/teacher/public) is self-declared and does not grant privileges.
5. Before opening to the public: test two distinct member accounts cannot read or modify one another or assign roles; test an authorized administrator can list profiles; test signout, invalid and expired links, mobile/desktop, SMTP deliverability, and abuse controls. Review security and privacy terms. The management list currently retrieves at most 1000 profiles, not the full authentication roster. No course progress, payments or role editing UI yet.
References: https://supabase.com/docs/guides/auth/auth-email-passwordless and https://supabase.com/docs/guides/security/production-checklist .

## V1.8.37: verification checklist

- The site is still a pilot. Keep public promotion off. Built-in SMTP is only for Supabase project team addresses and is unsuitable for public registration.
- In Authentication → Email Templates, use `docs/account-otp-template.html` for the OTP flow. Check both Magic Link (returning member) and Confirm Signup (first-time member) in this project's dashboard; if both are used, update both. The account form accepts either six or eight digits during migration. The provider chooses the actual email code length. The template and server settings are not activated by publishing GitHub Pages.
- For Brevo, configure the verified sender and relay only in the Supabase dashboard. Use an SMTP key, not an API key. Check the Supabase Auth log for the existing Gmail 500 before retrying. Do not enable provider click tracking on auth mail.
- The previous magic-link template remains compatible with same-browser PKCE when the redirect is exact. The app now handles PKCE callback errors explicitly and removes callback query parameters from the address bar. An email OTP is preferred if the mail app opens a different browser.
- In a controlled pilot, verify a first-time member and a returning member, then confirm own profile save and reload. Verify that a regular member sees only their own profile and never the management list; confirm a trusted test admin can read the list. The confirmed owner UUID must be checked in Authentication → Users before assigning the Super Admin role. No phone collection or SMS was activated by this release.

References: [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [PKCE sessions](https://supabase.com/docs/guides/auth/sessions/pkce-flow), [Brevo SMTP setup](https://developers.brevo.com/docs/supabase-smtp-integration).

## First email verification and subsequent password login

- The member uses their email as the username and creates a distinct Banan AI password after the first email-code or same-browser PKCE confirmation. The desk is not opened after a fresh verification in the account screen until the password save succeeds. Existing, already-authenticated sessions are not forcibly interrupted.
- Returning members use **email and site password**. **Forgot password / set password for existing members** checks control of the registered email through the current email OTP template with `shouldCreateUser: false`, then lets the verified member set a new password. The signup path uses `shouldCreateUser: true`. The app does not read anyone’s email-account password or send the site password outside Supabase Auth.
- The transient password-setup checkpoint stores only a verified user ID and the selected flow in the current tab’s session storage, never the entered password or verification code. The account page checks the authenticated, verified account again before changing its password. This checkpoint is a UI flow, not an authorization boundary: keep Supabase RLS enabled, tested and independent of client flags, and keep the provider’s SMTP and email rate controls in place.
- Live pilot verification still required: use an authorized test mailbox to try signup → email-code confirmation → password creation → sign out → password login → recovery → password change. Confirm the old password no longer works and the new one does. Test the existing-member recovery path, the configured server password policy, expired-code handling, an incognito session, and both phone and desktop. No signup should be promoted before role/RLS and delivery checks are complete.

References: [Password login](https://supabase.com/docs/reference/javascript/auth-signinwithpassword), [Email verification](https://supabase.com/docs/reference/javascript/auth-signinwithotp), [Update the authenticated user](https://supabase.com/docs/reference/javascript/auth-updateuser).

## OTP length and site password policy

- The account page requires a minimum of eight characters for a new site password (a longer unique passphrase is recommended). Keep the server-side minimum and protections aligned. Existing passwords are not changed.
- To move from eight to six digits, set the project’s email OTP length to 6 in Supabase Auth and update any live template text that explicitly says eight digits. Keep the token placeholder unchanged and retain expiry and rate limits. The page accepts six and eight digits during rollout; Supabase decides which issued code is valid. Confirm a fresh device receives six digits for registration and recovery before declaring the migration complete. This repository change alone does not alter Supabase settings.
