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

export type CartItem = CartProduct & {
  quantity: number;
};

type CartState = {
  items: CartItem[];
  loading: boolean;
  loadFailed: boolean;
};

const initialState: CartState = {
  items: [],
  loading: false,
  loadFailed: false,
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

export const loadServerCart = createAction('[Cart] Load Server Cart');

export const serverCartLoaded = createAction(
  '[Cart API] Cart Loaded',
  props<{ items: CartItem[] }>(),
);

export const serverCartLoadFailed = createAction('[Cart API] Cart Load Failed');

export const saveServerCartQuantity = createAction(
  '[Cart] Save Server Item Quantity',
  props<{ id: number; quantity: number }>(),
);

export const removeServerCartItem = createAction(
  '[Cart] Remove Server Item',
  props<{ id: number }>(),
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
    on(loadServerCart, (state) => ({
      ...state,
      loading: true,
      loadFailed: false,
    })),
    on(serverCartLoaded, (state, { items }) => ({
      ...state,
      items,
      loading: false,
      loadFailed: false,
    })),
    on(serverCartLoadFailed, (state) => ({
      ...state,
      loading: false,
      loadFailed: true,
    })),
    on(saveServerCartQuantity, removeServerCartItem, (state) => ({
      ...state,
      loading: true,
      loadFailed: false,
    })),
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

export const selectCartBlocked = createSelector(
  cartFeature.selectLoading,
  cartFeature.selectLoadFailed,
  (loading, loadFailed) => loading || loadFailed,
);
