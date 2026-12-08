-- Second tenant: proves the same app serves different businesses with no code changes.
-- owner_email is set separately in the SQL Editor so no real address is committed.
insert into businesses (slug, name, phone, hours, service_area, services, not_offered, policies)
values (
  'gulf-coast-detailing',
  'Gulf Coast Mobile Detailing',
  '(727) 555-0199',
  'Tue–Sun 7am–5pm, closed Monday',
  array['Clearwater', 'Largo', 'Dunedin', 'Palm Harbor', 'Tarpon Springs', 'St. Petersburg'],
  '[
    {"name": "Express wash and vacuum", "price": "$60–$90"},
    {"name": "Full interior detail", "price": "$150–$250 depending on size and condition"},
    {"name": "Full detail, inside and out", "price": "$200–$350"},
    {"name": "Ceramic coating", "price": "Quote only, after seeing the paint"}
  ]'::jsonb,
  array['Window tinting', 'Dent repair', 'Paint correction', 'Boat detailing'],
  array['We come to you; no water or power hookup needed', 'Rain reschedules are free', 'Ceramic coating needs a 50% deposit']
)
returning id;
