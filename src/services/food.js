// www/food.json is built from USDA FoodData Central by tools/build_food.py. Values per 100 g.
let list = null;
export async function loadFoods() {
  if (list) return list;
  const r = await fetch('food.json');
  if (!r.ok) throw new Error('no food list');
  list = (await r.json()).foods.map(([name, kcal, protein, carbs, fat]) => ({
    name,
    kcal,
    protein,
    carbs,
    fat,
    low: name.toLowerCase(),
  }));
  return list;
}
export function searchFoods(foods, query, limit = 30) {
  const words = query
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);
  if (!words.length) return [];
  const score = (f) => (f.low.startsWith(words[0]) ? 0 : 1000) + f.low.length;
  return foods
    .filter((f) => words.every((w) => f.low.includes(w)))
    .sort((a, b) => score(a) - score(b))
    .slice(0, limit);
}
