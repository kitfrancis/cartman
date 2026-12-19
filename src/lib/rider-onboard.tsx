import { createContext, useContext, useState, type ReactNode } from "react";

export type DocKey =
  "license" | "selfie" | "orcr" | "vehiclePhotos" | "clearance" | "mtop";

export type RiderForm = {
  phone: string;
  fullName: string;
  birthdate: string;
  barangay: string;
  emergencyContact: string;
  gcash: string;
  service: "pabakal" | "hatud";
  vehicleType: string;
  plate: string;
  vehicleModel: string;
  maxAbante: number;
  docs: Partial<Record<DocKey, string>>;
  notInMyName: boolean;
  clearanceType: "NBI" | "Police" | "Barangay";
};

const initial: RiderForm = {
  phone: "",
  fullName: "",
  birthdate: "",
  barangay: "",
  emergencyContact: "",
  gcash: "",
  service: "hatud",
  vehicleType: "Tricycle",
  plate: "",
  vehicleModel: "",
  maxAbante: 1000,
  docs: {},
  notInMyName: false,
  clearanceType: "NBI",
};

const Ctx = createContext<{
  form: RiderForm;
  update: (patch: Partial<RiderForm>) => void;
} | null>(null);

export function RiderOnboardingProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<RiderForm>(initial);
  const update = (patch: Partial<RiderForm>) =>
    setForm((f) => ({ ...f, ...patch }));
  return <Ctx.Provider value={{ form, update }}>{children}</Ctx.Provider>;
}

export function useRiderForm() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useRiderForm must be used inside the provider");
  return c;
}
