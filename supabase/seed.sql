insert into businesses (slug, name, phone, hours, service_area, services, not_offered, policies, owner_email)
values (
  'sunshine',
  'Sunshine Pressure Washing',
  '(727) 555-0142',
  'Mon–Sat 8am–6pm, closed Sunday',
  array['Clearwater', 'Largo', 'Dunedin', 'Palm Harbor', 'Safety Harbor', 'Seminole'],
  '[
    {"name": "Driveway cleaning", "price": "$150–$250 depending on size"},
    {"name": "House soft wash, 1 story", "price": "$300–$450"},
    {"name": "House soft wash, 2 story", "price": "$450–$650"},
    {"name": "Pool cage / lanai cleaning", "price": "$200–$350"},
    {"name": "Roof soft wash", "price": "Quote only, after an on-site look"}
  ]'::jsonb,
  array['Window cleaning', 'Gutter repair', 'Interior cleaning', 'Commercial parking lots'],
  array['Free estimates', 'Licensed and insured', 'Rain reschedules are free'],
  'owner@example.com'
)
returning id;