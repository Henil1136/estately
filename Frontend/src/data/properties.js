const u = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`
const imgs = {
  a: ['photo-1600596542815-ffad4c1539a9', 'photo-1600585154340-be6161a56a0c', 'photo-1600607687939-ce8a6c25118c', 'photo-1600566753190-17f0baa2a6c3'],
  b: ['photo-1512917774080-9991f1c4c750', 'photo-1613490493576-7fde63acd811', 'photo-1600047509807-ba8f99d2cdde', 'photo-1600585154526-990dced4db0d'],
  c: ['photo-1545324418-cc1a3fa10c00', 'photo-1560448204-e02f11c3d0e2', 'photo-1502672260266-1c1ef2d93688', 'photo-1556909114-f6e7ad7d3136'],
  d: ['photo-1568605114967-8130f3a36994', 'photo-1570129477492-45c003edd2be', 'photo-1583608205776-bfd35f0d9f83', 'photo-1600573472592-401b489a3cdc'],
}
const mk = (k) => imgs[k].map(u)
const agent = { name: 'Riya Shah', phone: '+91 98765 43210', role: 'Senior property advisor' }
export const properties = [
  { id: 'p1', title: 'Modern 3BHK with river view', city: 'Ahmedabad', locality: 'Sabarmati Riverfront', type: 'Apartment', purpose: 'Buy', price: 9500000, beds: 3, baths: 3, area: 1850, featured: true, images: mk('a'), amenities: ['Parking', 'Gym', 'Lift', '24/7 Security', 'Garden', 'Power backup'], description: 'A bright, airy apartment on a high floor with uninterrupted river views, a modular kitchen and two large balconies. Walking distance to the riverfront promenade and metro.', agent },
  { id: 'p2', title: 'Spacious villa with private garden', city: 'Ahmedabad', locality: 'Bopal', type: 'Villa', purpose: 'Buy', price: 21500000, beds: 4, baths: 4, area: 3200, featured: true, images: mk('b'), amenities: ['Parking', 'Garden', 'Swimming pool', 'Club house', '24/7 Security', 'Power backup'], description: 'Gated-community villa with a private lawn, double-height living room and a home office. Close to schools and the SP Ring Road.', agent },
  { id: 'p3', title: 'Cozy 2BHK near metro', city: 'Ahmedabad', locality: 'Navrangpura', type: 'Apartment', purpose: 'Rent', price: 28000, beds: 2, baths: 2, area: 1100, featured: true, images: mk('c'), amenities: ['Parking', 'Lift', 'Furnished', '24/7 Security'], description: 'Fully furnished apartment in the heart of the city, ten minutes from the metro station and the business district.', agent },
  { id: 'p4', title: 'Premium 4BHK sea-facing residence', city: 'Mumbai', locality: 'Worli', type: 'Apartment', purpose: 'Buy', price: 78000000, beds: 4, baths: 5, area: 2900, featured: true, images: mk('d'), amenities: ['Parking', 'Gym', 'Swimming pool', 'Concierge', 'Lift', 'Club house'], description: 'Luxury residence with floor-to-ceiling windows and a sea view from every bedroom. Includes two covered parking slots.', agent },
  { id: 'p5', title: 'Student-friendly 1BHK', city: 'Pune', locality: 'Kothrud', type: 'Apartment', purpose: 'Rent', price: 16000, beds: 1, baths: 1, area: 620, featured: false, images: mk('c'), amenities: ['Lift', 'Furnished', 'Wi-Fi ready'], description: 'Compact, well-lit flat close to colleges and cafes. Maintenance and water charges are included.', agent },
  { id: 'p6', title: 'Row house in a green township', city: 'Surat', locality: 'Vesu', type: 'House', purpose: 'Buy', price: 12800000, beds: 3, baths: 3, area: 2100, featured: false, images: mk('a'), amenities: ['Parking', 'Garden', 'Club house', '24/7 Security'], description: 'Corner row house with a terrace and a small front garden, inside a quiet township with parks and a clubhouse.', agent },
  { id: 'p7', title: 'Commercial office on SG Highway', city: 'Ahmedabad', locality: 'SG Highway', type: 'Commercial', purpose: 'Rent', price: 85000, beds: 0, baths: 2, area: 1800, featured: false, images: mk('b'), amenities: ['Parking', 'Lift', 'Power backup', '24/7 Security', 'Conference room'], description: 'Ready-to-move office with an open floor plan, a meeting room and a reception area, on one of the busiest business corridors.', agent },
  { id: 'p8', title: 'Plot in a gated residential layout', city: 'Bengaluru', locality: 'Whitefield', type: 'Plot', purpose: 'Buy', price: 15500000, beds: 0, baths: 0, area: 2400, featured: false, images: mk('d'), amenities: ['Gated community', 'Roads & drainage', '24/7 Security'], description: 'Clear-title east-facing plot with approved layout, wide roads and utilities already in place.', agent },
]
export const cities = ['Ahmedabad', 'Mumbai', 'Pune', 'Surat', 'Bengaluru']
export const types = ['House', 'Villa', 'Apartment', 'Land', 'Farm', 'Plot', 'Commercial']
export const formatPrice = (n, purpose) => {
  const s = n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(2)} L` : `₹${n.toLocaleString('en-IN')}`
  return purpose === 'Rent' ? `${s}/mo` : s
}
