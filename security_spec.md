# Security Specification for BU Part-Time Job Platform

## 1. Data Invariants
- **User Integrity**: Users can only modify their own profiles.
- **Role Locking**: Users cannot elevate their own roles to 'admin'.
- **Immortal Fields**: Fields like `createdAt` and `ownerId` cannot be changed after creation.
- **Job Approval**: Jobs default to unapproved (`isApproved: false`) unless created by an admin or approved by an admin.
- **Chat Boundaries**: Users can only send/read messages in application threads where they are either the applicant or the employer.

## 2. The "Dirty Dozen" Payloads
These payloads attempt to bypass authorization, pollute the database, or escalate privileges:
1. **Privilege Escalation**: Attempting to set `role: "admin"` during signup.
2. **Identity Theft**: Creating/editing another user's profile with a foreign `userId`.
3. **Impersonated Message**: Sending a chat message in someone else's application thread or setting `senderId` to another user.
4. **Illegal Job Modification**: An employer editing a job post owned by another employer.
5. **Unauthorized Job Approval**: An employer self-approving their job vacancy (`isApproved: true`).
6. **Double Application**: Submitting double applications.
7. **Junk ID Poisoning**: Trying to create records with huge, invalid IDs containing special characters.
8. **Malicious Ban Lift**: Banned students attempting to reset `isBanned` to `false` on their own profile.
9. **Fake Applications**: Submitting applications under foreign student IDs.
10. **Shadow Field Injection**: Writing documents with unlisted metadata keys to flood resource quotas.
11. **Negative Salary**: Posting a job with negative salary or hourly wage.
12. **Status Skipping**: Modifying job status backwards, e.g., from `completed` directly back to `recruiting`.

## 3. Test Cases (TDD Blueprint)
We ensure that security rules strictly return `PERMISSION_DENIED` for all malicious write actions.
All timestamps must refer to `request.time` for consistency and security.
