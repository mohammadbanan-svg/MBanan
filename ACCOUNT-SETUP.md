# Banan AI membership
The UI is published in account.html. Registration is disabled by default; no personal data is collected until a real backend is configured.

1. Create a dedicated Supabase project. Run account-schema.sql in its SQL editor. Enable email confirmations, email sign-in and magic-link templates. Set Site URL and redirect allowlist to https://mohammadbanan-svg.github.io/MBanan/account.html .
2. Set up a verified sending domain and custom SMTP for public signups, configure rate limits and abuse protection. Do not put SMTP credentials, database passwords, secret keys or service-role keys in GitHub.
3. In account-config.json set url to project HTTPS URL and publishableKey to sb_publishable_... (only public browser key). Set enabled true only after access policies are installed and verified.
4. Sign in with the owner's email, confirm it, and use the SQL editor to assign the exact verified auth.users UUID super_admin in member_roles. Other admin roles can only be assigned by the database owner. Profile kind (engineer/student/teacher/public) is self-declared and does not grant privileges.
5. Before opening to the public: test two distinct member accounts cannot read or modify one another or assign roles; test an authorized administrator can list profiles; test signout, invalid and expired links, mobile/desktop, SMTP deliverability, and abuse controls. Review security and privacy terms. The management list currently retrieves at most 1000 profiles, not the full authentication roster. No course progress, payments or role editing UI yet.
References: https://supabase.com/docs/guides/auth/auth-email-passwordless and https://supabase.com/docs/guides/security/production-checklist .
