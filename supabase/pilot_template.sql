-- Template for a pilot demo business. Copy it, fill it from the business's PUBLIC website,
-- and run it in the SQL Editor. Then send them frontdesk-by-ben.vercel.app/try/<slug>.
--
-- Rules for real businesses:
--  * Only use what their website or Google profile actually says.
--  * If they don't publish prices, use "Quote only" for every service. Never estimate a real business's prices.
--  * Leave owner_email and owner_id empty until they agree to a pilot.
insert into businesses (slug, name, phone, hours, service_area, services, not_offered, policies)
values (
  'their-business-name',                       -- lowercase letters, numbers and dashes
  'Their Business Name',
  '(727) 000-0000',
  'Mon–Fri 8am–5pm',
  array['Clearwater', 'Largo'],
  '[
    {"name": "Service one", "price": "Quote only"},
    {"name": "Service two", "price": "$100–$200"}
  ]'::jsonb,
  array[]::text[],                               -- services they clearly don't offer, if stated
  array['Licensed and insured']                  -- only policies they state publicly
);
