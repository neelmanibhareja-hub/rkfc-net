// The six reefers on the quay. Fruit/origin pairs come from RKFC's own import records (PRODUCT.md).
export const CONTAINERS = [
  { id: 'mandarins-za', fruit: 'Mandarins', origin: 'South Africa', accent: '#ef7d1a' },
  { id: 'oranges-eg', fruit: 'Oranges', origin: 'Egypt', accent: '#f3a51b' },
  { id: 'apples-nz', fruit: 'Apples', origin: 'New Zealand', accent: '#c4302b' },
  { id: 'grapes-cl', fruit: 'Grapes', origin: 'Chile', accent: '#6c3a8c' },
  { id: 'avocados-tz', fruit: 'Avocados', origin: 'Tanzania', accent: '#4c7a2a' },
  { id: 'dragon-vn', fruit: 'Dragon fruit', origin: 'Vietnam', accent: '#d2336c' },
];

// Journey stages, in scroll order. `rail` is the label on the journey rail.
export const STAGES = ['quay', 'load', 'sea', 'arrive', 'road', 'store', 'market'];
