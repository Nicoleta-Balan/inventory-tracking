// Address of the Express API. Locally it is the default below; for deployment set VITE_API_URL.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Suggestions shown in the category field. The user can still type a different category.
export const CATEGORY_SUGGESTIONS = [
  'Electronics',
  'Furniture',
  'Appliances',
  'Jewelry',
  'Clothing',
  'Tools',
  'Sports',
  'Other',
];
