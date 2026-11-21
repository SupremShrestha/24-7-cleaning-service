-- Placeholder services. Edit these to match your blueprint's service list.
insert into services
  (slug, name_en, name_ne, description_en, description_ne, sort_order)
values
  ('home-cleaning', 'Home cleaning', 'घर सरसफाइ',
   'Regular cleaning for apartments and houses.',
   'अपार्टमेन्ट तथा घरको नियमित सरसफाइ।', 1),
  ('deep-cleaning', 'Deep cleaning', 'गहिरो सरसफाइ',
   'Thorough top-to-bottom cleaning, including kitchens and bathrooms.',
   'भान्सा र बाथरूमसहित माथिदेखि तलसम्म पूर्ण सरसफाइ।', 2),
  ('office-cleaning', 'Office cleaning', 'कार्यालय सरसफाइ',
   'Cleaning for offices, shops and commercial spaces.',
   'कार्यालय, पसल र व्यावसायिक स्थलको सरसफाइ।', 3),
  ('move-in-out-cleaning', 'Move-in / move-out cleaning', 'सर्नुअघि–पछिको सरसफाइ',
   'Get a rental or new home ready before you move.',
   'सर्नुअघि वा पछि घर तयार पार्ने सरसफाइ।', 4),
  ('sofa-carpet-cleaning', 'Sofa and carpet cleaning', 'सोफा र कार्पेट सरसफाइ',
   'Fabric and carpet cleaning to remove stains and dust.',
   'दाग र धुलो हटाउन सोफा तथा कार्पेटको सरसफाइ।', 5),
  ('post-construction-cleaning', 'Post-construction cleaning', 'निर्माणपछिको सरसफाइ',
   'Removing dust and debris after construction or renovation.',
   'निर्माण वा मर्मतपछि धुलो र फोहोर हटाउने सरसफाइ।', 6)
on conflict (slug) do nothing;