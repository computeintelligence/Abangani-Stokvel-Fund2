import { z } from "zod";

export const memberSchema = z.object({
  id: z.string(),
  trackingNumber: z.string(),
  fullName: z.string().min(1),
  surname: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  address: z.string().nullable().optional(),
  plan: z.string().nullable().optional(),
  planAmount: z.number().nullable().optional(),
  adminFee: z.number().nullable().optional(),
  joinMonth: z.number().nullable().optional(),
  joinYear: z.number().nullable().optional(),
  password: z.string().min(1),
  referredByAffiliate: z.string().nullable().optional(),
  nextOfKinName: z.string().nullable().optional(),
  nextOfKinPhone: z.string().nullable().optional(),
  nextOfKinRelationship: z.string().nullable().optional(),
  status: z.string().default("pending"),
  createdAt: z.string().optional(),
});

export const insertMemberSchema = memberSchema.omit({
  id: true,
  trackingNumber: true,
  createdAt: true,
}).partial({ status: true });

export const childSchema = z.object({
  id: z.string(),
  memberId: z.string(),
  fullName: z.string().min(1),
  gender: z.string().nullable().optional(),
  school: z.string().min(1),
  grade: z.string().min(1),
  uniformSize: z.string().nullable().optional(),
  shoeSize: z.string().nullable().optional(),
});

export const insertChildSchema = childSchema.omit({ id: true });

export const paymentSchema = z.object({
  id: z.string(),
  memberId: z.string(),
  month: z.number().int(),
  year: z.number().int(),
  amount: z.number().int(),
  status: z.string().default("unpaid"),
  paymentMethod: z.string().nullable().optional(),
  reference: z.string().nullable().optional(),
  proofOfPayment: z.string().nullable().optional(),
  paidAt: z.string().nullable().optional(),
  verifiedAt: z.string().nullable().optional(),
});

export const insertPaymentSchema = paymentSchema.omit({
  id: true,
  paidAt: true,
  verifiedAt: true,
}).partial({ status: true });

export const supplierSchema = z.object({
  id: z.string(),
  trackingNumber: z.string().nullable().optional(),
  fullName: z.string().min(1),
  surname: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  password: z.string().min(1),
  businessName: z.string().min(1),
  businessType: z.string().min(1),
  registrationNumber: z.string().nullable().optional(),
  address: z.string().min(1),
  goodsSupplied: z.array(z.string()).min(1),
  nextOfKinName: z.string().nullable().optional(),
  nextOfKinPhone: z.string().nullable().optional(),
  nextOfKinRelationship: z.string().nullable().optional(),
  agreedToTerms: z.boolean(),
  status: z.string().default("approved"),
  createdAt: z.string().optional(),
});

export const insertSupplierSchema = supplierSchema.omit({
  id: true,
  status: true,
  createdAt: true,
}).partial({ trackingNumber: true });

export const affiliateSchema = z.object({
  id: z.string(),
  trackingNumber: z.string().nullable().optional(),
  affiliateCode: z.string().nullable().optional(),
  fullName: z.string().min(1),
  surname: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  password: z.string().min(1),
  address: z.string().nullable().optional(),
  bankName: z.string().nullable().optional(),
  accountNumber: z.string().nullable().optional(),
  nextOfKinName: z.string().nullable().optional(),
  nextOfKinPhone: z.string().nullable().optional(),
  nextOfKinRelationship: z.string().nullable().optional(),
  agreedToTerms: z.boolean(),
  status: z.string().default("approved"),
  totalClicks: z.number().int().default(0),
  totalConversions: z.number().int().default(0),
  commissionEarned: z.number().int().default(0),
  createdAt: z.string().optional(),
});

export const insertAffiliateSchema = affiliateSchema.omit({
  id: true,
  status: true,
  totalClicks: true,
  totalConversions: true,
  commissionEarned: true,
  createdAt: true,
}).partial({ trackingNumber: true, affiliateCode: true });

export const affiliateClickSchema = z.object({
  id: z.string(),
  affiliateId: z.string(),
  ipAddress: z.string().nullable().optional(),
  userAgent: z.string().nullable().optional(),
  createdAt: z.string().optional(),
});

export const affiliateConversionSchema = z.object({
  id: z.string(),
  affiliateId: z.string(),
  memberId: z.string(),
  status: z.string().default("earned"),
  commissionAmount: z.number().int().default(0),
  convertedAt: z.string().optional(),
});

export const loginSchema = z.object({
  phone: z.string().min(1),
  password: z.string().min(1),
});

export const signupSchema = z.object({
  fullName: z.string().min(1),
  surname: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  password: z.string().min(6),
  nextOfKinName: z.string().optional(),
  nextOfKinPhone: z.string().optional(),
  nextOfKinRelationship: z.string().optional(),
});

export const registrationSchema = z.object({
  plan: z.string(),
  planAmount: z.number(),
  adminFee: z.number(),
  address: z.string().optional(),
  children: z.array(
    z.object({
      fullName: z.string().min(1),
      gender: z.string().optional(),
      school: z.string().min(1),
      grade: z.string().min(1),
      uniformSize: z.string().optional(),
      shoeSize: z.string().optional(),
    }),
  ).min(1),
  agreedToTerms: z.boolean(),
});

export const supplierSignupSchema = z.object({
  fullName: z.string().min(1),
  surname: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  password: z.string().min(6),
  businessName: z.string().min(1),
  businessType: z.string().min(1),
  registrationNumber: z.string().optional(),
  address: z.string().min(1),
  goodsSupplied: z.array(z.string()).min(1),
  nextOfKinName: z.string().optional(),
  nextOfKinPhone: z.string().optional(),
  nextOfKinRelationship: z.string().optional(),
  agreedToTerms: z.boolean(),
});

export const supplierLoginSchema = z.object({
  phone: z.string().min(1),
  password: z.string().min(1),
});

export const affiliateSignupSchema = z.object({
  fullName: z.string().min(1),
  surname: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(10),
  password: z.string().min(6),
  address: z.string().optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  nextOfKinName: z.string().optional(),
  nextOfKinPhone: z.string().optional(),
  nextOfKinRelationship: z.string().optional(),
  agreedToTerms: z.boolean(),
});

export const affiliateLoginSchema = z.object({
  phone: z.string().min(1),
  password: z.string().min(1),
});

export const PLANS = {
  primary: {
    name: "Primary School",
    amount: 195,
    adminFee: 45,
    contribution: 150,
    description: "School uniforms and full stationery for primary school learners",
    perChild: true,
  },
  highschool: {
    name: "High School",
    amount: 295,
    adminFee: 45,
    contribution: 250,
    description: "School uniforms and full stationery for high school learners",
    perChild: true,
  },
  cashback: {
    name: "Cashback",
    amount: 500,
    adminFee: 60,
    contribution: 440,
    description: "Cashback plan - withdraw funds at the beginning of the year for school supplies",
    perChild: false,
  },
} as const;

export function getCashbackFees(amount: number) {
  const adminFeeRate = 0.12;
  const adminFee = Math.round(amount * adminFeeRate);
  return { adminFee, contribution: amount - adminFee };
}

export const AFFILIATE_COMMISSION_PER_CONVERSION = 60;
export const AFFILIATE_MAX_CONVERSIONS = 12;

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const GRADES = [
  "Grade R",
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
] as const;

export type Member = z.infer<typeof memberSchema>;
export type InsertMember = z.infer<typeof insertMemberSchema>;
export type Child = z.infer<typeof childSchema>;
export type InsertChild = z.infer<typeof insertChildSchema>;
export type Payment = z.infer<typeof paymentSchema>;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Supplier = z.infer<typeof supplierSchema>;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type Affiliate = z.infer<typeof affiliateSchema>;
export type InsertAffiliate = z.infer<typeof insertAffiliateSchema>;
export type AffiliateClick = z.infer<typeof affiliateClickSchema>;
export type AffiliateConversion = z.infer<typeof affiliateConversionSchema>;
