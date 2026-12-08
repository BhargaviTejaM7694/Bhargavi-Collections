"use client";

import { CartProvider } from "@/context/CartContext";
import { ProductDataProvider } from "@/context/ProductDataContext";
import { CustomerAuthProvider } from "@/context/CustomerAuthContext";
import { ReactNode } from "react";
import ScrollToTop from "./ScrollToTop";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <CustomerAuthProvider>
      <ProductDataProvider>
        <CartProvider>
          <ScrollToTop />
          {children}
        </CartProvider>
      </ProductDataProvider>
    </CustomerAuthProvider>
  );
}
