-- Each business gets a short public name used in widget and embed URLs,
-- e.g. /embed/sunshine. Slugs are public; ids stay internal.
alter table businesses add column slug text unique;

update businesses set slug = 'sunshine' where name = 'Sunshine Pressure Washing';
update businesses set slug = 'sunshine-evals' where name = 'Sunshine Pressure Washing (Evals)';

alter table businesses alter column slug set not null;
alter table businesses
  add constraint businesses_slug_format check (slug ~ '^[a-z0-9-]{1,50}$');
