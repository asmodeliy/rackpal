"""Reduce the Foundation, SR Legacy and FNDDS JSON zips of USDA FoodData Central (CC0) to www/food.json.

Usage: python3 -I tools/build_food.py <zip>...
Download: https://fdc.nal.usda.gov/download-datasets (the Branded set is left out for its size)
"""
import json
import sys
import zipfile
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / 'www' / 'food.json'
# Nutrient numbers. Foundation foods may give energy as 957 or 958 instead of 208.
KCAL, PROTEIN, CARBS, FAT = ('208', '958', '957'), ('203',), ('205',), ('204',)


def value(nutrients, numbers):
    for n in numbers:
        if n in nutrients:
            return round(nutrients[n], 1)
    return None


def foods(path):
    with zipfile.ZipFile(path) as z:
        for name in z.namelist():
            if name.endswith('.json'):
                data = json.loads(z.read(name))
                for rows in data.values():
                    yield from rows


def main(paths):
    seen, out = set(), []
    for path in paths:  # earlier files win on duplicate names
        for f in foods(path):
            if not isinstance(f, dict):
                continue
            title = ' '.join(str(f.get('description', '')).split())
            nut = {}
            for item in f.get('foodNutrients', []):
                number = str(item.get('nutrient', {}).get('number', ''))
                amount = item.get('amount')
                if isinstance(amount, (int, float)):
                    nut[number] = amount
            kcal = value(nut, KCAL)
            if not title or kcal is None or title.lower() in seen:
                continue
            seen.add(title.lower())
            out.append([title, kcal, value(nut, PROTEIN) or 0, value(nut, CARBS) or 0, value(nut, FAT) or 0])
    out.sort(key=lambda r: r[0].lower())
    OUT.write_text(json.dumps({'source': 'USDA FoodData Central', 'per': '100 g', 'foods': out}, separators=(',', ':')))
    print(f'{len(out)} foods, {OUT.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main(sys.argv[1:])
