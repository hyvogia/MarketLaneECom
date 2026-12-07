import { createContext, useEffect, useState, type ReactNode } from "react";
import axios from "../axios";
import type { CartItem, ProductItem } from "../types/models";

interface AppContextValue {
  data: ProductItem[];
  isError: string;
  cart: CartItem[];
  addToCart: (product: ProductItem) => void;
  removeFromCart: (productId: number) => void;
  refreshData: (category?: string) => Promise<void>;
  clearCart: () => void;
}

const AppContext = createContext<AppContextValue>({
  data: [],
  isError: "",
  cart: [],
  addToCart: () => {},
  removeFromCart: () => {},
  refreshData: async () => {},
  clearCart: () => {},
});

const readStoredCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem("cart");
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
};

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<ProductItem[]>([]);
  const [isError, setIsError] = useState("");
  const [cart, setCart] = useState<CartItem[]>(readStoredCart);

  const addToCart = (product: ProductItem) => {
    const index = cart.findIndex((item) => item.id === product.id);
    const updatedCart =
      index !== -1
        ? cart.map((item, i) => (i === index ? { ...item, quantity: item.quantity + 1 } : item))
        : [...cart, { ...product, quantity: 1 }];
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
  };

  const removeFromCart = (productId: number) => {
    const updatedCart = cart.filter((item) => item.id !== productId);
    setCart(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem("cart");
  };

  const refreshData = async (category?: string) => {
    try {
      const url = category ? `/products?category=${encodeURIComponent(category)}` : "/products";
      const response = await axios.get<ProductItem[]>(url);
      setData(response.data);
      setIsError("");
    } catch (error) {
      setIsError(error instanceof Error ? error.message : "Failed to fetch products");
    }
  };

  useEffect(() => {
    void refreshData();
  }, []);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  return (
    <AppContext.Provider value={{ data, isError, cart, addToCart, removeFromCart, refreshData, clearCart }}>
      {children}
    </AppContext.Provider>
  );
};

export default AppContext;
