-- Reset CoastWatch to its seed data before a demo.
-- Run in Supabase Dashboard -> SQL Editor. The API re-seeds empty tables on its next request.
truncate table public.reports, public.incidents, public.social_posts,
  public.notifications, public.audit_events, public.csv_previews;
