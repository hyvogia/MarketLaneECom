import { createContext, useCallback, useEffect, useState, type ReactNode } from "react";
import axios from "../axios";
import type { CartItem, ProductItem, PurchasedItem, UserProfile } from "../types/models";

interface AppContextValue {
  data: ProductItem[];
  isError: string;
  cart: CartItem[];
  credit: number | null;
  ownedProductIds: number[];
  addToCart: (product: ProductItem) => void;
  removeFromCart: (productId: number) => void;
  refreshData: (category?: string) => Promise<void>;
  refreshAccountState: () => Promise<void>;
  clearCart: () => void;
}

const AppContext = createContext<AppContextValue>({
  data: [],
  isError: "",
  cart: [],
  credit: null,
  ownedProductIds: [],
  addToCart: function () {},
  removeFromCart: function () {},
  refreshData: async function () {},
  refreshAccountState: async function () {},
  clearCart: function () {},
});

function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem("cart");
    if (raw) {
      return JSON.parse(raw) as CartItem[];
    }
    return [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ProductItem[]>([]);
  const [isError, setIsError] = useState("");
  const [cart, setCart] = useState<CartItem[]>(readStoredCart);
  const [credit, setCredit] = useState<number | null>(null);
  const [ownedProductIds, setOwnedProductIds] = useState<number[]>([]);

  const refreshAccountState = useCallback(async function () {
    const token = localStorage.getItem("token");
    if (!token) {
      setCredit(null);
      setOwnedProductIds([]);
      return;
    }

    try {
      const [meRes, libraryRes] = await Promise.all([
        axios.get<UserProfile>("/user/me"),
        axios.get<PurchasedItem[]>("/orders/library"),
      ]);
      setCredit(Number(meRes.data.credit));
      const ids = (libraryRes.data || []).map(function (item) {
        return item.productId;
      });
      setOwnedProductIds(ids);
      setCart(function (prev) {
        return prev.filter(function (item) {
          return !ids.includes(item.id);
        });
      });
    } catch {
      setCredit(null);
      setOwnedProductIds([]);
    }
  }, []);

  function addToCart(product: ProductItem) {
    if (ownedProductIds.includes(product.id)) {
      return;
    }
    const exists = cart.some(function (item) {
      return item.id === product.id;
    });
    if (exists) {
      return;
    }
    const updatedCart = [...cart, { ...product, quantity: 1 }];
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
  }

  function removeFromCart(productId: number) {
    const updatedCart = cart.filter(function (item) {
      return item.id !== productId;
    });
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
  }

  function clearCart() {
    setCart([]);
    localStorage.removeItem("cart");
  }

  const refreshData = useCallback(async function (category?: string) {
    try {
      let url = "/products";
      if (category) {
        url = `/products?category=${encodeURIComponent(category)}`;
      }
      const response = await axios.get<ProductItem[]>(url);
      setData(response.data);
      setIsError("");
    } catch (error) {
      if (error instanceof Error) {
        setIsError(error.message);
      } else {
        setIsError("Failed to fetch products");
      }
    }
  }, []);

  useEffect(
    function () {
      void refreshData();
      void refreshAccountState();

      function onAuthChanged() {
        void refreshAccountState();
      }
      window.addEventListener("authChanged", onAuthChanged);
      window.addEventListener("storage", onAuthChanged);
      return function () {
        window.removeEventListener("authChanged", onAuthChanged);
        window.removeEventListener("storage", onAuthChanged);
      };
    },
    [refreshData, refreshAccountState]
  );

  useEffect(
    function () {
      localStorage.setItem("cart", JSON.stringify(cart));
    },
    [cart]
  );

  return (
    <AppContext.Provider value={{ data, isError, cart, credit, ownedProductIds, addToCart, removeFromCart, refreshData, refreshAccountState, clearCart }}>
      {children}
    </AppContext.Provider>
  );
}

export default AppContext;
