// Tips are consumable purchases and unlock nothing. Prices come from the store, already localised.
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import { native } from './native.js';

const IDS = ['tip_small', 'tip_medium', 'tip_large'];
export async function tipProducts() {
  if (!native) return [];
  try {
    const { products } = await NativePurchases.getProducts({
      productIdentifiers: IDS,
      productType: PURCHASE_TYPE.INAPP,
    });
    return IDS.map((id) => products.find((p) => p.identifier === id))
      .filter(Boolean)
      .map((p) => ({ id: p.identifier, price: p.priceString }));
  } catch {
    return [];
  }
}
export const buyTip = (id) =>
  NativePurchases.purchaseProduct({
    productIdentifier: id,
    productType: PURCHASE_TYPE.INAPP,
    isConsumable: true,
  });
