import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { fetchApi, getAuthToken } from "../utils/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

function dispatchCartUpdated() {
  window.dispatchEvent(new Event("cartUpdated"));
}

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [addingProductId, setAddingProductId] = useState(null);
  const [lastAddedProductId, setLastAddedProductId] = useState(null);

  const fetchCart = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setItems([]);
      return [];
    }
    setLoading(true);
    setError("");
    try {
      const data = await fetchApi("cart/", { method: "GET" });
      const list = Array.isArray(data?.items) ? data.items : [];
      setItems(list);
      dispatchCartUpdated();
      return list;
    } catch (e) {
      setError(e?.message || "Could not load cart.");
      setItems([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (user && getAuthToken()) {
      fetchCart();
    } else {
      setItems([]);
    }
  }, [user, authLoading, fetchCart]);

  const addToCart = useCallback(
    async (productId, quantity = 1) => {
      if (!getAuthToken()) {
        throw new Error("Please sign in to add items to your cart.");
      }
      setAddingProductId(productId);
      setError("");
      try {
        await fetchApi("cart/", {
          method: "POST",
          body: { product_id: productId, quantity },
        });
        await fetchCart();
        setLastAddedProductId(productId);
        window.setTimeout(() => setLastAddedProductId(null), 2000);
      } catch (e) {
        setError(e?.message || "Could not add to cart.");
        throw e;
      } finally {
        setAddingProductId(null);
      }
    },
    [fetchCart]
  );

  const updateQuantity = useCallback(
    async (cartItemId, quantity) => {
      if (quantity < 1) {
        setError("Quantity must be at least 1.");
        return;
      }
      setAddingProductId(null);
      setError("");
      try {
        await fetchApi(`cart/${cartItemId}`, {
          method: "PUT",
          body: { quantity },
        });
        await fetchCart();
      } catch (e) {
        setError(e?.message || "Could not update quantity.");
        throw e;
      }
    },
    [fetchCart]
  );

  const removeFromCart = useCallback(
    async (cartItemId) => {
      setError("");
      try {
        await fetchApi(`cart/${cartItemId}`, { method: "DELETE" });
        await fetchCart();
      } catch (e) {
        setError(e?.message || "Could not remove item.");
        throw e;
      }
    },
    [fetchCart]
  );

  const totalItemCount = useMemo(
    () => items.reduce((sum, line) => sum + (line.quantity || 0), 0),
    [items]
  );

  const totalPrice = useMemo(() => {
    return items.reduce((sum, line) => {
      const p = line.product;
      const price = p && typeof p.price === "number" ? p.price : 0;
      return sum + price * (line.quantity || 0);
    }, 0);
  }, [items]);

  const lineForProductId = useCallback(
    (productId) => items.find((l) => l.product_id === productId),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      loading,
      error,
      setError,
      fetchCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      totalItemCount,
      totalPrice,
      addingProductId,
      lastAddedProductId,
      lineForProductId,
    }),
    [
      items,
      loading,
      error,
      fetchCart,
      addToCart,
      updateQuantity,
      removeFromCart,
      totalItemCount,
      totalPrice,
      addingProductId,
      lastAddedProductId,
      lineForProductId,
    ]
  );

  return (
    <CartContext.Provider value={value}>{children}</CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
