-- Voer dit eenmaal uit in de SQL-editor van het gekoppelde Supabase-project.
-- De bestanden blijven privé; alleen de twee projectaccounts kunnen leeslinks maken.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'transcripten',
  'transcripten',
  false,
  10485760,
  array['application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do update
set public = false,
    file_size_limit = 10485760,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Projectleden lezen transcripten" on storage.objects;

create policy "Projectleden lezen transcripten"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'transcripten'
  and lower(auth.jwt() ->> 'email') in (
    'n.dohmen@student.han.nl',
    'fi.heijneman@student.han.nl'
  )
);
