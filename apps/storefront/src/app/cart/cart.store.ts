import {
  createAction,
  createFeature,
  createReducer,
  createSelector,
  on,
  props,
} from '@ngrx/store';

type CartProduct = {
  id: number;
  name: string;
  price: number;
};

export type CartItem = CartProduct & { quantity: number };

const initialState: { items: CartItem[] } = {
  items: [],
};

export const addToCart = createAction(
  '[Catalog] Add to Cart',
  props<{ product: CartProduct }>(),
);

export const setCartItemQuantity = createAction(
  '[Cart] Set Item Quantity',
  props<{ id: number; quantity: number }>(),
);

export const removeFromCart = createAction(
  '[Cart] Remove Item',
  props<{ id: number }>(),
);

export const restoreCart = createAction(
  '[Cart Storage] Restore Cart',
  props<{ items: CartItem[] }>(),
);

export const cartFeature = createFeature({
  name: 'cart',
  reducer: createReducer(
    initialState,
    on(addToCart, (state, { product }) => {
      const { id, name, price } = product;

      if (!state.items.some((item) => item.id === id)) {
        return {
          ...state,
          items: [...state.items, { id, name, price, quantity: 1 }],
        };
      }

      return {
        ...state,
        items: state.items.map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + 1 } : item,
        ),
      };
    }),
    on(setCartItemQuantity, (state, { id, quantity }) => {
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        return state;
      }

      return {
        ...state,
        items: state.items.map((item) =>
          item.id === id ? { ...item, quantity } : item,
        ),
      };
    }),
    on(removeFromCart, (state, { id }) => ({
      ...state,
      items: state.items.filter((item) => item.id !== id),
    })),
    on(restoreCart, (state, { items }) => ({ ...state, items })),
  ),
});

export const selectTotalQuantity = createSelector(
  cartFeature.selectItems,
  (items) => items.reduce((total, item) => total + item.quantity, 0),
);

export const selectCartSubtotal = createSelector(
  cartFeature.selectItems,
  (items) =>
    items.reduce((total, item) => total + item.price * item.quantity, 0),
);
