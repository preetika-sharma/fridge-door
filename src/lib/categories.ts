import type { PaletteColor } from './theme';

/** Store aisles, in the order a typical shop walks them. */
export const CATEGORIES = [
  'Produce',
  'Bakery',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Frozen',
  'Pantry',
  'Snacks',
  'Beverages',
  'Household',
  'Personal Care',
  'Other',
] as const;

const KEYWORDS: Record<string, string[]> = {
  Produce: [
    'apple', 'banana', 'orange', 'lemon', 'lime', 'grape', 'berry', 'berries', 'strawberr', 'blueberr', 'raspberr', 'mango',
    'pear', 'peach', 'plum', 'melon', 'watermelon', 'pineapple', 'avocado', 'tomato', 'potato', 'onion', 'garlic', 'ginger',
    'carrot', 'celery', 'lettuce', 'spinach', 'kale', 'cabbage', 'broccoli', 'cauliflower', 'cucumber', 'pepper', 'chili',
    'zucchini', 'squash', 'mushroom', 'corn', 'peas', 'beans green', 'cilantro', 'coriander', 'parsley', 'basil', 'mint',
    'herb', 'salad', 'fruit', 'vegetable', 'veggie', 'okra', 'eggplant', 'beet', 'radish', 'sweet potato', 'kiwi', 'cherry',
  ],
  Bakery: ['bread', 'bagel', 'bun', 'roll', 'croissant', 'muffin', 'tortilla', 'naan', 'pita', 'cake', 'baguette', 'loaf'],
  'Meat & Seafood': [
    'chicken', 'beef', 'pork', 'lamb', 'mutton', 'turkey', 'bacon', 'sausage', 'ham', 'steak', 'mince', 'ground',
    'fish', 'salmon', 'tuna', 'shrimp', 'prawn', 'cod', 'tilapia', 'seafood', 'meat',
  ],
  'Dairy & Eggs': [
    'milk', 'cheese', 'yogurt', 'yoghurt', 'butter', 'cream', 'egg', 'paneer', 'curd', 'ghee', 'kefir', 'cottage', 'mozzarella',
    'cheddar', 'parmesan', 'sour cream', 'half and half',
  ],
  Frozen: ['frozen', 'ice cream', 'popsicle', 'pizza', 'fries', 'nugget', 'ice'],
  Pantry: [
    'rice', 'pasta', 'noodle', 'flour', 'sugar', 'salt', 'oil', 'vinegar', 'sauce', 'ketchup', 'mayo', 'mustard', 'spice',
    'cereal', 'oat', 'lentil', 'dal', 'bean', 'chickpea', 'can', 'canned', 'soup', 'honey', 'jam', 'peanut butter', 'syrup',
    'baking', 'yeast', 'stock', 'broth', 'masala', 'cumin', 'turmeric', 'atta', 'quinoa', 'coffee', 'tea',
  ],
  Snacks: ['chips', 'crisps', 'cookie', 'biscuit', 'cracker', 'chocolate', 'candy', 'popcorn', 'nuts', 'almond', 'cashew', 'granola', 'bar', 'pretzel'],
  Beverages: ['water', 'juice', 'soda', 'pop', 'cola', 'sparkling', 'beer', 'wine', 'kombucha', 'drink', 'lemonade'],
  Household: [
    'paper towel', 'toilet paper', 'tissue', 'napkin', 'detergent', 'soap', 'dish', 'trash bag', 'garbage bag', 'foil',
    'cling', 'wrap', 'sponge', 'cleaner', 'bleach', 'battery', 'batteries', 'light bulb', 'ziploc', 'bag',
  ],
  'Personal Care': ['shampoo', 'conditioner', 'toothpaste', 'toothbrush', 'floss', 'deodorant', 'lotion', 'razor', 'sunscreen', 'diaper', 'wipes', 'vitamin', 'medicine'],
};

export function nameKey(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Best-guess aisle for an item name. Keywords match at the start of a word ("eggs" matches "egg",
 * "rice" doesn't match "ice"), and longer matches win ("peanut butter" beats "butter").
 */
export function guessCategory(name: string): string {
  const key = ` ${nameKey(name)}`;
  let best: { category: string; length: number } | null = null;
  for (const [category, words] of Object.entries(KEYWORDS)) {
    for (const word of words) {
      if (key.includes(` ${word}`) && (!best || word.length > best.length)) best = { category, length: word.length };
    }
  }
  return best?.category ?? 'Other';
}

/** Dot color for each aisle heading. */
export const CATEGORY_COLOR: Record<string, PaletteColor> = {
  Produce: 'green',
  Bakery: 'yellow',
  'Meat & Seafood': 'red',
  'Dairy & Eggs': 'blue',
  Frozen: 'teal',
  Pantry: 'orange',
  Snacks: 'pink',
  Beverages: 'purple',
  Household: 'teal',
  'Personal Care': 'pink',
};

export function categoryRank(category: string) {
  const i = (CATEGORIES as readonly string[]).indexOf(category);
  return i === -1 ? CATEGORIES.length : i;
}
