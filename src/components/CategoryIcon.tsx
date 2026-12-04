import React from "react";
import { Zap, Droplets, Wifi, Building2, ShieldCheck, Landmark, Smartphone, FileText, CreditCard, Stethoscope, GraduationCap, Bus } from "lucide-react-native";
import { C } from "../theme";
import type { BillCategory } from "../data";

// Re-created: your original file was missing. Same props as before (category, size, color).
const ICONS: Record<BillCategory, any> = {
  electricity: Zap,
  water: Droplets,
  internet: Wifi, // Cable/Internet
  rent: Building2, // Real Estate
  insurance: ShieldCheck,
  loan: Landmark, // Loans
  phone: Smartphone, // Telecoms
  other: FileText, // Others
  creditcard: CreditCard,
  health: Stethoscope, // Healthcare
  school: GraduationCap, // Schools
  transport: Bus, // Transportation
};

export function CategoryIcon({
  category,
  size = 20,
  color = C.primary,
}: {
  category: BillCategory;
  size?: number;
  color?: string;
}) {
  const Icon = ICONS[category] ?? FileText;
  return <Icon size={size} color={color} strokeWidth={1.75} />;
}
