alter policy "Publiczny odczyt ogłoszeń pomocy"
on public.help_items
using (
  status <> 'archived'
  or user_id = (select auth.uid())
);
