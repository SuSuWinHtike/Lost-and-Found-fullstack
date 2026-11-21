// Pet categories, breeds, and colours
export const initialPetTypes = [
  { id: 't1', name: 'Dog', icon: 'dog', count: 18 },
  { id: 't2', name: 'Cat', icon: 'cat', count: 14 }
];

export const initialBreeds = [
  { id: 'b1', petType: 'Dog', name: 'Golden Retriever' },
  { id: 'b2', petType: 'Dog', name: 'Siberian Husky' },
  { id: 'b3', petType: 'Dog', name: 'Pomeranian' },
  { id: 'b4', petType: 'Dog', name: 'Poodle' },
  { id: 'b5', petType: 'Dog', name: 'Corgi' },
  { id: 'b6', petType: 'Dog', name: 'German Shepherd' },
  { id: 'b7', petType: 'Dog', name: 'Beagle' },
  { id: 'b8', petType: 'Dog', name: 'Shih Tzu' },
  { id: 'b9', petType: 'Dog', name: 'Local Mixed Dog' },

  { id: 'b10', petType: 'Cat', name: 'Persian Cat' },
  { id: 'b11', petType: 'Cat', name: 'British Shorthair' },
  { id: 'b12', petType: 'Cat', name: 'Siamese' },
  { id: 'b13', petType: 'Cat', name: 'Maine Coon' },
  { id: 'b14', petType: 'Cat', name: 'Scottish Fold' },
  { id: 'b15', petType: 'Cat', name: 'Domestic Short Hair (Local)' },
  { id: 'b16', petType: 'Cat', name: 'Bengal' }
];

export const initialColours = [
  { id: 'c1', name: 'Golden / Cream', hex: '#E5A93C' },
  { id: 'c2', name: 'White', hex: '#FFFFFF' },
  { id: 'c3', name: 'Black', hex: '#1C1917' },
  { id: 'c4', name: 'Brown / Chocolate', hex: '#78350F' },
  { id: 'c5', name: 'Orange / Ginger', hex: '#F97316' },
  { id: 'c6', name: 'Grey / Silver', hex: '#94A3B8' },
  { id: 'c7', name: 'Tricolor (White/Black/Brown)', hex: '#B45309' },
  { id: 'c8', name: 'Calico / Tortoiseshell', hex: '#D97706' },
  { id: 'c9', name: 'Cream / Beige', hex: '#FDE68A' }
];

const colorHexByName = new Map([
  ['black', '#1C1917'],
  ['black & tan', '#30251F'],
  ['blue', '#3B82F6'],
  ['brown', '#78350F'],
  ['brown / chocolate', '#78350F'],
  ['cream', '#FFFDD0'],
  ['cream / beige', '#FDE68A'],
  ['ginger / red', '#DC5A23'],
  ['golden / cream', '#E5A93C'],
  ['grey', '#94A3B8'],
  ['grey / silver', '#94A3B8'],
  ['orange & white', '#F97316'],
  ['orange / ginger', '#F97316'],
  ['tricolor', '#B45309'],
  ['tricolor (white/black/brown)', '#B45309'],
  ['white', '#FFFFFF'],
  ['white & grey', '#9CA3AF'],
]);

export const getColorHex = (name) =>
  colorHexByName.get(String(name || '').trim().toLowerCase()) || '#94A3B8';
