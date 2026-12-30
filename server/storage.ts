import crypto from "crypto";
import { SupabaseStorage } from "./supabase-storage";
import type {
  Member,
  InsertMember,
  Child,
  InsertChild,
  Payment,
  InsertPayment,
  Supplier,
  InsertSupplier,
  Affiliate,
  InsertAffiliate,
  AffiliateClick,
  AffiliateConversion,
} from "@shared/schema";

function createId(): string {
  return crypto.randomUUID();
}

function now(): string {
  return new Date().toISOString();
}

const members = new Map<string, Member>();
const children = new Map<string, Child>();
const payments = new Map<string, Payment>();
const suppliers = new Map<string, Supplier>();
const affiliates = new Map<string, Affiliate>();
const affiliateClicks = new Map<string, AffiliateClick>();
const affiliateConversions = new Map<string, AffiliateConversion>();

export interface IStorage {
  createMember(data: InsertMember & { trackingNumber: string }): Promise<Member>;
  getMemberById(id: string): Promise<Member | undefined>;
  getMemberByPhone(phone: string): Promise<Member | undefined>;
  getAllMembers(): Promise<Member[]>;
  updateMemberStatus(id: string, status: string): Promise<void>;
  updateMember(id: string, data: Partial<Member>): Promise<Member>;
  deleteMember(id: string): Promise<void>;
  createChild(data: InsertChild): Promise<Child>;
  getChildrenByMember(memberId: string): Promise<Child[]>;
  updateChild(id: string, data: Partial<Child>): Promise<void>;
  deleteChild(id: string): Promise<void>;
  createPayment(data: InsertPayment): Promise<Payment>;
  getPaymentsByMember(memberId: string): Promise<Payment[]>;
  getAllPayments(): Promise<Payment[]>;
  updatePaymentStatus(id: string, status: string, reference?: string, method?: string, proofOfPayment?: string): Promise<void>;
  getStats(): Promise<{
    totalMembers: number;
    active: number;
    pending: number;
    totalRevenue: number;
    tierBreakdown: Record<string, number>;
    totalSuppliers: number;
    totalAffiliates: number;
  }>;
  getMembersWithDetails(): Promise<(Member & { children: Child[]; payments: Payment[] })[]>;
  createSupplier(data: InsertSupplier): Promise<Supplier>;
  getSupplierById(id: string): Promise<Supplier | undefined>;
  getSupplierByPhone(phone: string): Promise<Supplier | undefined>;
  updateSupplier(id: string, data: Partial<Supplier>): Promise<Supplier>;
  getAllSuppliers(): Promise<Supplier[]>;
  deleteSupplier(id: string): Promise<void>;
  createAffiliate(data: InsertAffiliate & { trackingNumber: string; affiliateCode: string }): Promise<Affiliate>;
  getAffiliateById(id: string): Promise<Affiliate | undefined>;
  getAffiliateByPhone(phone: string): Promise<Affiliate | undefined>;
  getAffiliateByCode(code: string): Promise<Affiliate | undefined>;
  updateAffiliate(id: string, data: Partial<Affiliate>): Promise<Affiliate>;
  getAllAffiliates(): Promise<Affiliate[]>;
  deleteAffiliate(id: string): Promise<void>;
  recordAffiliateClick(affiliateId: string, ipAddress?: string, userAgent?: string): Promise<void>;
  getAffiliateClicks(affiliateId: string): Promise<AffiliateClick[]>;
  createAffiliateConversion(affiliateId: string, memberId: string, commissionAmount: number): Promise<AffiliateConversion>;
  getAffiliateConversions(affiliateId: string): Promise<AffiliateConversion[]>;
  updateConversionStatus(id: string, status: string): Promise<void>;
  getMembersByAffiliateCode(affiliateCode: string): Promise<Member[]>;
}

export class InMemoryStorage implements IStorage {
  async createMember(data: InsertMember & { trackingNumber: string }): Promise<Member> {
    const id = createId();
    const member: Member = {
      id,
      trackingNumber: data.trackingNumber,
      fullName: data.fullName,
      surname: data.surname,
      email: data.email,
      phone: data.phone,
      address: data.address ?? null,
      plan: data.plan ?? null,
      planAmount: data.planAmount ?? null,
      adminFee: data.adminFee ?? null,
      joinMonth: data.joinMonth ?? null,
      joinYear: data.joinYear ?? null,
      password: data.password,
      referredByAffiliate: data.referredByAffiliate ?? null,
      nextOfKinName: data.nextOfKinName ?? null,
      nextOfKinPhone: data.nextOfKinPhone ?? null,
      nextOfKinRelationship: data.nextOfKinRelationship ?? null,
      status: data.status ?? "pending",
      createdAt: now(),
    };
    members.set(id, member);
    return member;
  }

  async getMemberById(id: string): Promise<Member | undefined> {
    return members.get(id);
  }

  async getMemberByPhone(phone: string): Promise<Member | undefined> {
    return Array.from(members.values()).find((member) => member.phone === phone);
  }

  async getAllMembers(): Promise<Member[]> {
    return Array.from(members.values());
  }

  async updateMemberStatus(id: string, status: string): Promise<void> {
    const member = members.get(id);
    if (!member) return;
    members.set(id, { ...member, status });
  }

  async updateMember(id: string, data: Partial<Member>): Promise<Member> {
    const member = members.get(id);
    if (!member) throw new Error("Member not found");
    const updated = { ...member, ...data };
    members.set(id, updated);
    return updated;
  }

  async deleteMember(id: string): Promise<void> {
    for (const [childId, child] of children.entries()) {
      if (child.memberId === id) children.delete(childId);
    }
    for (const [paymentId, payment] of payments.entries()) {
      if (payment.memberId === id) payments.delete(paymentId);
    }
    members.delete(id);
  }

  async createChild(data: InsertChild): Promise<Child> {
    const child: Child = {
      id: createId(),
      memberId: data.memberId,
      fullName: data.fullName,
      gender: data.gender ?? null,
      school: data.school,
      grade: data.grade,
      uniformSize: data.uniformSize ?? null,
      shoeSize: data.shoeSize ?? null,
    };
    children.set(child.id, child);
    return child;
  }

  async getChildrenByMember(memberId: string): Promise<Child[]> {
    return Array.from(children.values()).filter((child) => child.memberId === memberId);
  }

  async updateChild(id: string, data: Partial<Child>): Promise<void> {
    const child = children.get(id);
    if (!child) return;
    children.set(id, { ...child, ...data });
  }

  async deleteChild(id: string): Promise<void> {
    children.delete(id);
  }

  async createPayment(data: InsertPayment): Promise<Payment> {
    const payment: Payment = {
      id: createId(),
      memberId: data.memberId,
      month: data.month,
      year: data.year,
      amount: data.amount,
      status: data.status ?? "unpaid",
      paymentMethod: data.paymentMethod ?? null,
      reference: data.reference ?? null,
      proofOfPayment: data.proofOfPayment ?? null,
      paidAt: data.paidAt ?? null,
      verifiedAt: data.verifiedAt ?? null,
    };
    payments.set(payment.id, payment);
    return payment;
  }

  async getPaymentsByMember(memberId: string): Promise<Payment[]> {
    return Array.from(payments.values()).filter((payment) => payment.memberId === memberId);
  }

  async getAllPayments(): Promise<Payment[]> {
    return Array.from(payments.values());
  }

  async updatePaymentStatus(id: string, status: string, reference?: string, method?: string, proofOfPayment?: string): Promise<void> {
    const payment = payments.get(id);
    if (!payment) return;
    const updated: Payment = {
      ...payment,
      status,
      reference: reference ?? payment.reference,
      paymentMethod: method ?? payment.paymentMethod,
      proofOfPayment: proofOfPayment ?? payment.proofOfPayment,
      paidAt: status === "paid" || status === "verified" ? now() : payment.paidAt,
      verifiedAt: status === "verified" ? now() : payment.verifiedAt,
    };
    payments.set(id, updated);
  }

  async getStats() {
    const allMembers = await this.getAllMembers();
    const allPayments = await this.getAllPayments();
    const allSuppliers = await this.getAllSuppliers();
    const allAffiliates = await this.getAllAffiliates();

    const active = allMembers.filter((m) => m.status === "active").length;
    const pending = allMembers.filter((m) => m.status === "pending").length;
    const totalRevenue = allPayments
      .filter((p) => p.status === "paid" || p.status === "verified")
      .reduce((sum, payment) => sum + payment.amount, 0);

    const tierBreakdown: Record<string, number> = {};
    for (const member of allMembers) {
      const planName = member.plan ?? "unassigned";
      tierBreakdown[planName] = (tierBreakdown[planName] || 0) + 1;
    }

    return {
      totalMembers: allMembers.length,
      active,
      pending,
      totalRevenue,
      tierBreakdown,
      totalSuppliers: allSuppliers.length,
      totalAffiliates: allAffiliates.length,
    };
  }

  async getMembersWithDetails(): Promise<(Member & { children: Child[]; payments: Payment[] })[]> {
    const allMembers = await this.getAllMembers();
    return Promise.all(
      allMembers.map(async (member) => ({
        ...member,
        children: await this.getChildrenByMember(member.id),
        payments: await this.getPaymentsByMember(member.id),
      })),
    );
  }

  async createSupplier(data: InsertSupplier): Promise<Supplier> {
    const supplier: Supplier = {
      id: createId(),
      trackingNumber: data.trackingNumber ?? null,
      fullName: data.fullName,
      surname: data.surname,
      email: data.email,
      phone: data.phone,
      password: data.password,
      businessName: data.businessName,
      businessType: data.businessType,
      registrationNumber: data.registrationNumber ?? null,
      address: data.address,
      goodsSupplied: data.goodsSupplied,
      nextOfKinName: data.nextOfKinName ?? null,
      nextOfKinPhone: data.nextOfKinPhone ?? null,
      nextOfKinRelationship: data.nextOfKinRelationship ?? null,
      agreedToTerms: data.agreedToTerms,
      status: data.status ?? "approved",
      createdAt: now(),
    };
    suppliers.set(supplier.id, supplier);
    return supplier;
  }

  async getSupplierById(id: string): Promise<Supplier | undefined> {
    return suppliers.get(id);
  }

  async getSupplierByPhone(phone: string): Promise<Supplier | undefined> {
    return Array.from(suppliers.values()).find((supplier) => supplier.phone === phone);
  }

  async updateSupplier(id: string, data: Partial<Supplier>): Promise<Supplier> {
    const supplier = suppliers.get(id);
    if (!supplier) throw new Error("Supplier not found");
    const updated = { ...supplier, ...data };
    suppliers.set(id, updated);
    return updated;
  }

  async getAllSuppliers(): Promise<Supplier[]> {
    return Array.from(suppliers.values());
  }

  async deleteSupplier(id: string): Promise<void> {
    suppliers.delete(id);
  }

  async createAffiliate(data: InsertAffiliate & { trackingNumber: string; affiliateCode: string }): Promise<Affiliate> {
    const affiliate: Affiliate = {
      id: createId(),
      trackingNumber: data.trackingNumber,
      affiliateCode: data.affiliateCode,
      fullName: data.fullName,
      surname: data.surname,
      email: data.email,
      phone: data.phone,
      password: data.password,
      address: data.address ?? null,
      bankName: data.bankName ?? null,
      accountNumber: data.accountNumber ?? null,
      nextOfKinName: data.nextOfKinName ?? null,
      nextOfKinPhone: data.nextOfKinPhone ?? null,
      nextOfKinRelationship: data.nextOfKinRelationship ?? null,
      agreedToTerms: data.agreedToTerms,
      status: data.status ?? "approved",
      totalClicks: data.totalClicks ?? 0,
      totalConversions: data.totalConversions ?? 0,
      commissionEarned: data.commissionEarned ?? 0,
      createdAt: now(),
    };
    affiliates.set(affiliate.id, affiliate);
    return affiliate;
  }

  async getAffiliateById(id: string): Promise<Affiliate | undefined> {
    return affiliates.get(id);
  }

  async getAffiliateByPhone(phone: string): Promise<Affiliate | undefined> {
    return Array.from(affiliates.values()).find((affiliate) => affiliate.phone === phone);
  }

  async getAffiliateByCode(code: string): Promise<Affiliate | undefined> {
    return Array.from(affiliates.values()).find((affiliate) => affiliate.affiliateCode === code);
  }

  async updateAffiliate(id: string, data: Partial<Affiliate>): Promise<Affiliate> {
    const affiliate = affiliates.get(id);
    if (!affiliate) throw new Error("Affiliate not found");
    const updated = { ...affiliate, ...data };
    affiliates.set(id, updated);
    return updated;
  }

  async getAllAffiliates(): Promise<Affiliate[]> {
    return Array.from(affiliates.values());
  }

  async deleteAffiliate(id: string): Promise<void> {
    for (const [clickId, click] of affiliateClicks.entries()) {
      if (click.affiliateId === id) affiliateClicks.delete(clickId);
    }
    for (const [conversionId, conversion] of affiliateConversions.entries()) {
      if (conversion.affiliateId === id) affiliateConversions.delete(conversionId);
    }
    affiliates.delete(id);
  }

  async recordAffiliateClick(affiliateId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    const affiliate = affiliates.get(affiliateId);
    if (!affiliate) return;
    const click: AffiliateClick = {
      id: createId(),
      affiliateId,
      ipAddress: ipAddress ?? null,
      userAgent: userAgent ?? null,
      createdAt: now(),
    };
    affiliateClicks.set(click.id, click);
    affiliates.set(affiliateId, { ...affiliate, totalClicks: affiliate.totalClicks + 1 });
  }

  async getAffiliateClicks(affiliateId: string): Promise<AffiliateClick[]> {
    return Array.from(affiliateClicks.values()).filter((click) => click.affiliateId === affiliateId);
  }

  async createAffiliateConversion(affiliateId: string, memberId: string, commissionAmount: number): Promise<AffiliateConversion> {
    const affiliate = affiliates.get(affiliateId);
    if (!affiliate) throw new Error("Affiliate not found");
    const conversion: AffiliateConversion = {
      id: createId(),
      affiliateId,
      memberId,
      status: "earned",
      commissionAmount,
      convertedAt: now(),
    };
    affiliateConversions.set(conversion.id, conversion);
    affiliates.set(affiliateId, {
      ...affiliate,
      totalConversions: affiliate.totalConversions + 1,
      commissionEarned: affiliate.commissionEarned + commissionAmount,
    });
    return conversion;
  }

  async getAffiliateConversions(affiliateId: string): Promise<AffiliateConversion[]> {
    return Array.from(affiliateConversions.values()).filter((conversion) => conversion.affiliateId === affiliateId);
  }

  async updateConversionStatus(id: string, status: string): Promise<void> {
    const conversion = affiliateConversions.get(id);
    if (!conversion) return;
    affiliateConversions.set(id, { ...conversion, status });
  }

  async getMembersByAffiliateCode(affiliateCode: string): Promise<Member[]> {
    return Array.from(members.values()).filter((member) => member.referredByAffiliate === affiliateCode);
  }
}

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn("Supabase is not configured — using in-memory storage; data will reset on restart.");
}

export const storage: IStorage =
  supabaseUrl && supabaseServiceKey ? new SupabaseStorage(supabaseUrl, supabaseServiceKey) : new InMemoryStorage();
