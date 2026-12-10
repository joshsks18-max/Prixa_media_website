-- Public bucket for blog cover images. Only admins can upload, replace or delete.
-- Wrapped in a check so the migration also runs on plain Postgres (local tests) without the storage schema.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('blog-images', 'blog-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
    on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

    execute $p$drop policy if exists blog_images_admin_insert on storage.objects$p$;
    execute $p$drop policy if exists blog_images_admin_update on storage.objects$p$;
    execute $p$drop policy if exists blog_images_admin_delete on storage.objects$p$;
    execute $p$create policy blog_images_admin_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'blog-images' and public.is_admin())$p$;
    execute $p$create policy blog_images_admin_update on storage.objects for update to authenticated
      using (bucket_id = 'blog-images' and public.is_admin())$p$;
    execute $p$create policy blog_images_admin_delete on storage.objects for delete to authenticated
      using (bucket_id = 'blog-images' and public.is_admin())$p$;
  end if;
end
$$;
