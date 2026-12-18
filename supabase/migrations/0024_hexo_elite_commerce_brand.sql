-- Rename the default platform label while preserving the existing settings row.
alter table platform_settings alter column platform_name set default 'Hexo Elite Commerce';

update platform_settings
set platform_name = 'Hexo Elite Commerce', updated_at = now()
where platform_name is null
   or trim(platform_name) = ''
   or platform_name in ('AfterBuy', 'Hexo Elite AI');
