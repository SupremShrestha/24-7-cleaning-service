-- Areas we serve. Set is_active = false to stop accepting an area.
create table municipalities (
  slug text primary key,
  name_en text not null,
  name_ne text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

alter table municipalities enable row level security;

insert into municipalities (slug, name_en, name_ne, sort_order) values
  ('kathmandu',           'Kathmandu',           'काठमाडौँ',          1),
  ('lalitpur',            'Lalitpur',            'ललितपुर',           2),
  ('bhaktapur',           'Bhaktapur',           'भक्तपुर',           3),
  ('kirtipur',            'Kirtipur',            'कीर्तिपुर',          4),
  ('madhyapur-thimi',     'Madhyapur Thimi',     'मध्यपुर ठिमी',      5),
  ('budhanilkantha',      'Budhanilkantha',      'बुढानिलकण्ठ',       6),
  ('tokha',               'Tokha',               'टोखा',              7),
  ('tarakeshwar',         'Tarakeshwar',         'तारकेश्वर',         8),
  ('gokarneshwar',        'Gokarneshwar',        'गोकर्णेश्वर',       9),
  ('chandragiri',         'Chandragiri',         'चन्द्रागिरि',       10),
  ('nagarjun',            'Nagarjun',            'नागार्जुन',         11),
  ('kageshwari-manohara', 'Kageshwari-Manohara', 'कागेश्वरी मनोहरा',  12),
  ('shankharapur',        'Shankharapur',        'शङ्खरापुर',         13),
  ('dakshinkali',         'Dakshinkali',         'दक्षिणकाली',        14),
  ('godawari',            'Godawari',            'गोदावरी',           15),
  ('mahalaxmi',           'Mahalaxmi',           'महालक्ष्मी',        16),
  ('konjyosom',           'Konjyosom',           'कोन्ज्योसोम',       17),
  ('changunarayan',       'Changunarayan',       'चाँगुनारायण',       18),
  ('suryabinayak',        'Suryabinayak',        'सूर्यविनायक',       19);

-- Bookings must use a known area
alter table bookings
  add constraint bookings_municipality_fkey
  foreign key (municipality) references municipalities(slug);