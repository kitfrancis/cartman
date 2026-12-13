import { BARANGAYS } from "@/constants/barangay";
import { create } from "zustand";

export type Barangay = (typeof BARANGAYS)[number];
export type CartLine = {
  productId: string;
  name: string;
  price: number;
  unit: string;
  qty: number;
};

type CartState = {
  lines: Record<string, CartLine>;
  barangay: Barangay;
  setBarangay: (b: Barangay) => void;
  add: (p: Omit<CartLine, "qty">) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>((set) => ({
  lines: {},
  barangay: BARANGAYS[0],
  setBarangay: (barangay) => set({ barangay }),
  add: (p) =>
    set((s) => ({
      lines: {
        ...s.lines,
        [p.productId]: { ...p, qty: (s.lines[p.productId]?.qty ?? 0) + 1 },
      },
    })),
  remove: (productId) =>
    set((s) => {
      const line = s.lines[productId];
      if (!line) return s;
      const lines = { ...s.lines };
      if (line.qty <= 1) delete lines[productId];
      else lines[productId] = { ...line, qty: line.qty - 1 };
      return { lines };
    }),
  clear: () => set({ lines: {} }),
}));
