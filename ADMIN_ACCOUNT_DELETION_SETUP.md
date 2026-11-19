# Admin Account Deletion Setup

The Admin User Directory now includes a delete action for Student and Professor accounts. The delete action calls a server-side Next.js API route and uses Supabase Auth Admin API. Admin accounts are intentionally protected from deletion in this UI/API.

## Required server environment variable

Add this to the deployment environment (for example, Vercel Project Settings -> Environment Variables):

`SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key`

Use the service-role key from Supabase Project Settings -> API. Keep it server-side only. Do not prefix it with `NEXT_PUBLIC_`, do not put it in client code, and do not commit it to GitHub. Redeploy after adding it.

The existing `NEXT_PUBLIC_SUPABASE_URL` must also be configured as usual.

If the service-role key is absent, the API returns a configuration error and deletes nothing.

## Deletion behavior

- Only a logged-in user whose `profiles.role` is `admin` can call the endpoint.
- Only `student` and `professor` accounts can be deleted.
- The currently logged-in Admin and all Admin-role accounts are protected.
- Supabase Auth deletion is used so database foreign-key cascades can clean up related records. Any restrictive foreign-key dependency will cause Supabase to reject deletion; the UI displays the error rather than pretending it succeeded.
