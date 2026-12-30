import crypto from "crypto";
import type { IStorage } from "./storage";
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

/**
 * Supabase-backed storage (PostgREST).
 *
 * The live tables use the legacy column set: ids are text, dates are jsonb
 * holding an ISO string, and some numbers are stored as text (Members) or
 * bigint (Payments, Affiliates). The mappers below translate between those
 * columns and the app's camelCase models.
 */

const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();

const TABLES = {
  members: "Members",
  children: "Children",
  payments: "Payments",
  suppliers: "Suppliers",
  affiliates: "Affiliates",
  clicks: "Affiliates_Clicks",
  conversions: "Affiliate_Conversions",
} as const;

function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function asText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return typeof value === "string" ? value : String(value);
}

function numberToText(value: number | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  return value === null ? null : String(value);
}

function textToSize(value: string | null | undefined): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/* ------------------------------- mappers ------------------------------- */

function memberFromRow(row: any): Member {
  return {
    id: row.id,
    trackingNumber: row.tracking_number,
    fullName: row.full_name,
    surname: row.surname,
    email: row.email,
    phone: row.phone,
    address: row.address ?? null,
    plan: row.plan ?? null,
    planAmount: asNumber(row.plan_amount),
    adminFee: asNumber(row.admin_fee),
    joinMonth: asNumber(row.join_month),
    joinYear: asNumber(row.join_year),
    password: row.password,
    referredByAffiliate: row.referred_by_affiliate ?? null,
    nextOfKinName: row.next_of_kin_name ?? null,
    nextOfKinPhone: row.next_of_kin_phone ?? null,
    nextOfKinRelationship: row.next_of_kin_relationship ?? null,
    status: row.status ?? "pending",
    createdAt: asText(row.created_at) ?? undefined,
  };
}

function memberToRow(data: Partial<Member>): Record<string, any> {
  const row: Record<string, any> = {};
  const set = (column: string, value: unknown) => {
    if (value !== undefined) row[column] = value;
  };
  set("id", data.id);
  set("tracking_number", data.trackingNumber);
  set("full_name", data.fullName);
  set("surname", data.surname);
  set("email", data.email);
  set("phone", data.phone);
  set("address", data.address);
  set("plan", data.plan);
  set("plan_amount", numberToText(data.planAmount));
  set("admin_fee", numberToText(data.adminFee));
  set("join_month", numberToText(data.joinMonth));
  set("join_year", numberToText(data.joinYear));
  set("password", data.password);
  set("referred_by_affiliate", data.referredByAffiliate);
  set("next_of_kin_name", data.nextOfKinName);
  set("next_of_kin_phone", data.nextOfKinPhone);
  set("next_of_kin_relationship", data.nextOfKinRelationship);
  set("status", data.status);
  set("created_at", data.createdAt);
  return row;
}

function childFromRow(row: any): Child {
  return {
    id: row.id,
    memberId: row.member_id,
    fullName: row.full_name,
    gender: row.gender ?? null,
    school: row.school,
    grade: row.grade,
    uniformSize: row.uniform_size ?? null,
    shoeSize: asText(row.shoe_size),
  };
}

function childToRow(data: Partial<Child>): Record<string, any> {
  const row: Record<string, any> = {};
  const set = (column: string, value: unknown) => {
    if (value !== undefined) row[column] = value;
  };
  set("id", data.id);
  set("member_id", data.memberId);
  set("full_name", data.fullName);
  set("gender", data.gender);
  set("school", data.school);
  set("grade", data.grade);
  set("uniform_size", data.uniformSize);
  set("shoe_size", textToSize(data.shoeSize));
  return row;
}

function paymentFromRow(row: any): Payment {
  return {
    id: row.id,
    memberId: row.member_id,
    month: asNumber(row.month) ?? 0,
    year: asNumber(row.year) ?? 0,
    amount: asNumber(row.amount) ?? 0,
    status: row.status ?? "unpaid",
    paymentMethod: row.payment_method ?? null,
    reference: row.reference ?? null,
    proofOfPayment: row.proof_of_payment ?? null,
    paidAt: row.paid_at ?? null,
    verifiedAt: row.verified_at ?? null,
  };
}

function paymentToRow(data: Partial<Payment>): Record<string, any> {
  const row: Record<string, any> = {};
  const set = (column: string, value: unknown) => {
    if (value !== undefined) row[column] = value;
  };
  set("id", data.id);
  set("member_id", data.memberId);
  set("month", data.month);
  set("year", data.year);
  set("amount", data.amount);
  set("status", data.status);
  set("payment_method", data.paymentMethod);
  set("reference", data.reference);
  set("proof_of_payment", data.proofOfPayment);
  set("paid_at", data.paidAt);
  set("verified_at", data.verifiedAt);
  return row;
}

function supplierFromRow(row: any): Supplier {
  return {
    id: row.id,
    trackingNumber: row.tracking_number ?? null,
    fullName: row.full_name,
    surname: row.surname,
    email: row.email,
    phone: row.phone,
    password: row.password,
    businessName: row.business_name,
    businessType: row.business_type,
    registrationNumber: row.registration_number ?? null,
    address: row.address,
    goodsSupplied: Array.isArray(row.goods_supplied) ? row.goods_supplied : [],
    nextOfKinName: row.next_of_kin_name ?? null,
    nextOfKinPhone: row.next_of_kin_phone ?? null,
    nextOfKinRelationship: row.next_of_kin_relationship ?? null,
    agreedToTerms: Boolean(row.agreed_to_terms),
    status: row.status ?? "approved",
    createdAt: asText(row.created_at) ?? undefined,
  };
}

function supplierToRow(data: Partial<Supplier>): Record<string, any> {
  const row: Record<string, any> = {};
  const set = (column: string, value: unknown) => {
    if (value !== undefined) row[column] = value;
  };
  set("id", data.id);
  set("tracking_number", data.trackingNumber);
  set("full_name", data.fullName);
  set("surname", data.surname);
  set("email", data.email);
  set("phone", data.phone);
  set("password", data.password);
  set("business_name", data.businessName);
  set("business_type", data.businessType);
  set("registration_number", data.registrationNumber);
  set("address", data.address);
  set("goods_supplied", data.goodsSupplied);
  set("next_of_kin_name", data.nextOfKinName);
  set("next_of_kin_phone", data.nextOfKinPhone);
  set("next_of_kin_relationship", data.nextOfKinRelationship);
  set("agreed_to_terms", data.agreedToTerms);
  set("status", data.status);
  set("created_at", data.createdAt);
  return row;
}

function affiliateFromRow(row: any): Affiliate {
  return {
    id: row.id,
    trackingNumber: row.tracking_number ?? null,
    affiliateCode: row.affiliate_code ?? null,
    fullName: row.full_name,
    surname: row.surname,
    email: row.email,
    phone: row.phone,
    password: row.password,
    address: row.address ?? null,
    bankName: row.bank_name ?? null,
    accountNumber: row.account_number ?? null,
    nextOfKinName: row.next_of_kin_name ?? null,
    nextOfKinPhone: row.next_of_kin_phone ?? null,
    nextOfKinRelationship: row.next_of_kin_relationship ?? null,
    agreedToTerms: Boolean(row.agreed_to_terms),
    status: row.status ?? "approved",
    totalClicks: asNumber(row.total_clicks) ?? 0,
    totalConversions: asNumber(row.total_conversions) ?? 0,
    commissionEarned: asNumber(row.commission_earned) ?? 0,
    createdAt: asText(row.created_at) ?? undefined,
  };
}

function affiliateToRow(data: Partial<Affiliate>): Record<string, any> {
  const row: Record<string, any> = {};
  const set = (column: string, value: unknown) => {
    if (value !== undefined) row[column] = value;
  };
  set("id", data.id);
  set("tracking_number", data.trackingNumber);
  set("affiliate_code", data.affiliateCode);
  set("full_name", data.fullName);
  set("surname", data.surname);
  set("email", data.email);
  set("phone", data.phone);
  set("password", data.password);
  set("address", data.address);
  set("bank_name", data.bankName);
  set("account_number", data.accountNumber);
  set("next_of_kin_name", data.nextOfKinName);
  set("next_of_kin_phone", data.nextOfKinPhone);
  set("next_of_kin_relationship", data.nextOfKinRelationship);
  set("agreed_to_terms", data.agreedToTerms);
  set("status", data.status);
  set("total_clicks", data.totalClicks);
  set("total_conversions", data.totalConversions);
  set("commission_earned", data.commissionEarned);
  set("created_at", data.createdAt);
  return row;
}

function clickFromRow(row: any): AffiliateClick {
  return {
    id: row.id,
    affiliateId: row.affiliate_id,
    ipAddress: row.ip_address ?? null,
    userAgent: row.user_agent ?? null,
    createdAt: asText(row.created_at) ?? undefined,
  };
}

function conversionFromRow(row: any): AffiliateConversion {
  return {
    id: row.id,
    affiliateId: row.affiliate_id,
    memberId: row.member_id,
    status: row.status ?? "earned",
    commissionAmount: asNumber(row.commission_amount) ?? 0,
    convertedAt: asText(row.converted_at) ?? undefined,
  };
}

/* ------------------------------- storage ------------------------------- */

export class SupabaseStorage implements IStorage {
  private readonly url: string;
  private readonly key: string;

  constructor(url: string, key: string) {
    this.url = url.replace(/\/+$/, "");
    this.key = key;
  }

  private async rest<T = any>(
    table: string,
    options: { method?: string; query?: string; body?: unknown; prefer?: string } = {},
  ): Promise<T> {
    const { method = "GET", query, body, prefer = "return=representation" } = options;
    const response = await fetch(`${this.url}/rest/v1/${table}${query ? `?${query}` : ""}`, {
      method,
      headers: {
        apikey: this.key,
        Authorization: `Bearer ${this.key}`,
        "Content-Type": "application/json",
        Prefer: prefer,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`Supabase ${method} ${table} failed (${response.status}): ${text.slice(0, 300)}`);
    }
    return (text ? JSON.parse(text) : undefined) as T;
  }

  private filter(column: string, value: string) {
    return `${column}=eq.${encodeURIComponent(value)}`;
  }

  /* members */

  async createMember(data: InsertMember & { trackingNumber: string }): Promise<Member> {
    const row = memberToRow({
      id: uuid(),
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
    });
    const [created] = await this.rest<any[]>(TABLES.members, { method: "POST", body: row });
    return memberFromRow(created);
  }

  async getMemberById(id: string): Promise<Member | undefined> {
    const rows = await this.rest<any[]>(TABLES.members, { query: `${this.filter("id", id)}&limit=1` });
    return rows[0] ? memberFromRow(rows[0]) : undefined;
  }

  async getMemberByPhone(phone: string): Promise<Member | undefined> {
    const rows = await this.rest<any[]>(TABLES.members, { query: `${this.filter("phone", phone)}&limit=1` });
    return rows[0] ? memberFromRow(rows[0]) : undefined;
  }

  async getAllMembers(): Promise<Member[]> {
    const rows = await this.rest<any[]>(TABLES.members, { query: "select=*&order=created_at.asc" });
    return rows.map(memberFromRow);
  }

  async updateMemberStatus(id: string, status: string): Promise<void> {
    await this.rest(TABLES.members, { method: "PATCH", query: this.filter("id", id), body: { status } });
  }

  async updateMember(id: string, data: Partial<Member>): Promise<Member> {
    const rows = await this.rest<any[]>(TABLES.members, {
      method: "PATCH",
      query: this.filter("id", id),
      body: memberToRow(data),
    });
    if (!rows[0]) throw new Error("Member not found");
    return memberFromRow(rows[0]);
  }

  async deleteMember(id: string): Promise<void> {
    await this.rest(TABLES.children, { method: "DELETE", query: this.filter("member_id", id), prefer: "return=minimal" });
    await this.rest(TABLES.payments, { method: "DELETE", query: this.filter("member_id", id), prefer: "return=minimal" });
    await this.rest(TABLES.members, { method: "DELETE", query: this.filter("id", id), prefer: "return=minimal" });
  }

  /* children */

  async createChild(data: InsertChild): Promise<Child> {
    const row = childToRow({ ...data, id: uuid() });
    const [created] = await this.rest<any[]>(TABLES.children, { method: "POST", body: row });
    return childFromRow(created);
  }

  async getChildrenByMember(memberId: string): Promise<Child[]> {
    const rows = await this.rest<any[]>(TABLES.children, { query: this.filter("member_id", memberId) });
    return rows.map(childFromRow);
  }

  async updateChild(id: string, data: Partial<Child>): Promise<void> {
    await this.rest(TABLES.children, { method: "PATCH", query: this.filter("id", id), body: childToRow(data) });
  }

  async deleteChild(id: string): Promise<void> {
    await this.rest(TABLES.children, { method: "DELETE", query: this.filter("id", id), prefer: "return=minimal" });
  }

  /* payments */

  async createPayment(data: InsertPayment): Promise<Payment> {
    const row = paymentToRow({
      ...data,
      id: uuid(),
      status: data.status ?? "unpaid",
      paidAt: null,
      verifiedAt: null,
    });
    const [created] = await this.rest<any[]>(TABLES.payments, { method: "POST", body: row });
    return paymentFromRow(created);
  }

  async getPaymentsByMember(memberId: string): Promise<Payment[]> {
    const rows = await this.rest<any[]>(TABLES.payments, {
      query: `${this.filter("member_id", memberId)}&order=year.asc,month.asc`,
    });
    return rows.map(paymentFromRow);
  }

  async getAllPayments(): Promise<Payment[]> {
    const rows = await this.rest<any[]>(TABLES.payments, { query: "select=*" });
    return rows.map(paymentFromRow);
  }

  async updatePaymentStatus(
    id: string,
    status: string,
    reference?: string,
    method?: string,
    proofOfPayment?: string,
  ): Promise<void> {
    const existing = await this.rest<any[]>(TABLES.payments, { query: `${this.filter("id", id)}&limit=1` });
    const payment = existing[0] ? paymentFromRow(existing[0]) : undefined;
    if (!payment) return;

    await this.rest(TABLES.payments, {
      method: "PATCH",
      query: this.filter("id", id),
      body: paymentToRow({
        status,
        reference: reference ?? payment.reference ?? null,
        paymentMethod: method ?? payment.paymentMethod ?? null,
        proofOfPayment: proofOfPayment ?? payment.proofOfPayment ?? null,
        paidAt: status === "paid" || status === "verified" ? now() : payment.paidAt ?? null,
        verifiedAt: status === "verified" ? now() : payment.verifiedAt ?? null,
      }),
    });
  }

  /* stats & aggregates */

  async getStats() {
    const [allMembers, allPayments, allSuppliers, allAffiliates] = await Promise.all([
      this.getAllMembers(),
      this.getAllPayments(),
      this.getAllSuppliers(),
      this.getAllAffiliates(),
    ]);

    const active = allMembers.filter((member) => member.status === "active").length;
    const pending = allMembers.filter((member) => member.status === "pending").length;
    const totalRevenue = allPayments
      .filter((payment) => payment.status === "paid" || payment.status === "verified")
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
    const [allMembers, childRows, paymentRows] = await Promise.all([
      this.getAllMembers(),
      this.rest<any[]>(TABLES.children, { query: "select=*" }),
      this.rest<any[]>(TABLES.payments, { query: "select=*" }),
    ]);

    const childrenByMember = new Map<string, Child[]>();
    for (const row of childRows) {
      const child = childFromRow(row);
      const list = childrenByMember.get(child.memberId) ?? [];
      list.push(child);
      childrenByMember.set(child.memberId, list);
    }

    const paymentsByMember = new Map<string, Payment[]>();
    for (const row of paymentRows) {
      const payment = paymentFromRow(row);
      const list = paymentsByMember.get(payment.memberId) ?? [];
      list.push(payment);
      paymentsByMember.set(payment.memberId, list);
    }

    return allMembers.map((member) => ({
      ...member,
      children: childrenByMember.get(member.id) ?? [],
      payments: paymentsByMember.get(member.id) ?? [],
    }));
  }

  /* suppliers */

  async createSupplier(data: InsertSupplier): Promise<Supplier> {
    const row = supplierToRow({
      ...data,
      id: uuid(),
      status: "approved",
      createdAt: now(),
    });
    const [created] = await this.rest<any[]>(TABLES.suppliers, { method: "POST", body: row });
    return supplierFromRow(created);
  }

  async getSupplierById(id: string): Promise<Supplier | undefined> {
    const rows = await this.rest<any[]>(TABLES.suppliers, { query: `${this.filter("id", id)}&limit=1` });
    return rows[0] ? supplierFromRow(rows[0]) : undefined;
  }

  async getSupplierByPhone(phone: string): Promise<Supplier | undefined> {
    const rows = await this.rest<any[]>(TABLES.suppliers, { query: `${this.filter("phone", phone)}&limit=1` });
    return rows[0] ? supplierFromRow(rows[0]) : undefined;
  }

  async updateSupplier(id: string, data: Partial<Supplier>): Promise<Supplier> {
    const rows = await this.rest<any[]>(TABLES.suppliers, {
      method: "PATCH",
      query: this.filter("id", id),
      body: supplierToRow(data),
    });
    if (!rows[0]) throw new Error("Supplier not found");
    return supplierFromRow(rows[0]);
  }

  async getAllSuppliers(): Promise<Supplier[]> {
    const rows = await this.rest<any[]>(TABLES.suppliers, { query: "select=*&order=created_at.asc" });
    return rows.map(supplierFromRow);
  }

  async deleteSupplier(id: string): Promise<void> {
    await this.rest(TABLES.suppliers, { method: "DELETE", query: this.filter("id", id), prefer: "return=minimal" });
  }

  /* affiliates */

  async createAffiliate(data: InsertAffiliate & { trackingNumber: string; affiliateCode: string }): Promise<Affiliate> {
    const row = affiliateToRow({
      ...data,
      id: uuid(),
      status: "approved",
      totalClicks: 0,
      totalConversions: 0,
      commissionEarned: 0,
      createdAt: now(),
    });
    const [created] = await this.rest<any[]>(TABLES.affiliates, { method: "POST", body: row });
    return affiliateFromRow(created);
  }

  async getAffiliateById(id: string): Promise<Affiliate | undefined> {
    const rows = await this.rest<any[]>(TABLES.affiliates, { query: `${this.filter("id", id)}&limit=1` });
    return rows[0] ? affiliateFromRow(rows[0]) : undefined;
  }

  async getAffiliateByPhone(phone: string): Promise<Affiliate | undefined> {
    const rows = await this.rest<any[]>(TABLES.affiliates, { query: `${this.filter("phone", phone)}&limit=1` });
    return rows[0] ? affiliateFromRow(rows[0]) : undefined;
  }

  async getAffiliateByCode(code: string): Promise<Affiliate | undefined> {
    const rows = await this.rest<any[]>(TABLES.affiliates, { query: `${this.filter("affiliate_code", code)}&limit=1` });
    return rows[0] ? affiliateFromRow(rows[0]) : undefined;
  }

  async updateAffiliate(id: string, data: Partial<Affiliate>): Promise<Affiliate> {
    const rows = await this.rest<any[]>(TABLES.affiliates, {
      method: "PATCH",
      query: this.filter("id", id),
      body: affiliateToRow(data),
    });
    if (!rows[0]) throw new Error("Affiliate not found");
    return affiliateFromRow(rows[0]);
  }

  async getAllAffiliates(): Promise<Affiliate[]> {
    const rows = await this.rest<any[]>(TABLES.affiliates, { query: "select=*&order=created_at.asc" });
    return rows.map(affiliateFromRow);
  }

  async deleteAffiliate(id: string): Promise<void> {
    await this.rest(TABLES.clicks, { method: "DELETE", query: this.filter("affiliate_id", id), prefer: "return=minimal" });
    await this.rest(TABLES.conversions, { method: "DELETE", query: this.filter("affiliate_id", id), prefer: "return=minimal" });
    await this.rest(TABLES.affiliates, { method: "DELETE", query: this.filter("id", id), prefer: "return=minimal" });
  }

  async recordAffiliateClick(affiliateId: string, ipAddress?: string, userAgent?: string): Promise<void> {
    const affiliate = await this.getAffiliateById(affiliateId);
    if (!affiliate) return;

    await this.rest(TABLES.clicks, {
      method: "POST",
      prefer: "return=minimal",
      body: {
        id: uuid(),
        affiliate_id: affiliateId,
        ip_address: ipAddress ?? null,
        user_agent: userAgent ?? null,
        created_at: now(),
      },
    });
    await this.rest(TABLES.affiliates, {
      method: "PATCH",
      query: this.filter("id", affiliateId),
      prefer: "return=minimal",
      body: { total_clicks: affiliate.totalClicks + 1 },
    });
  }

  async getAffiliateClicks(affiliateId: string): Promise<AffiliateClick[]> {
    const rows = await this.rest<any[]>(TABLES.clicks, { query: this.filter("affiliate_id", affiliateId) });
    return rows.map(clickFromRow);
  }

  async createAffiliateConversion(
    affiliateId: string,
    memberId: string,
    commissionAmount: number,
  ): Promise<AffiliateConversion> {
    const affiliate = await this.getAffiliateById(affiliateId);
    if (!affiliate) throw new Error("Affiliate not found");

    const [created] = await this.rest<any[]>(TABLES.conversions, {
      method: "POST",
      body: {
        id: uuid(),
        affiliate_id: affiliateId,
        member_id: memberId,
        status: "earned",
        commission_amount: commissionAmount,
        converted_at: now(),
      },
    });

    await this.rest(TABLES.affiliates, {
      method: "PATCH",
      query: this.filter("id", affiliateId),
      prefer: "return=minimal",
      body: {
        total_conversions: affiliate.totalConversions + 1,
        commission_earned: affiliate.commissionEarned + commissionAmount,
      },
    });

    return conversionFromRow(created);
  }

  async getAffiliateConversions(affiliateId: string): Promise<AffiliateConversion[]> {
    const rows = await this.rest<any[]>(TABLES.conversions, { query: this.filter("affiliate_id", affiliateId) });
    return rows.map(conversionFromRow);
  }

  async updateConversionStatus(id: string, status: string): Promise<void> {
    await this.rest(TABLES.conversions, {
      method: "PATCH",
      query: this.filter("id", id),
      prefer: "return=minimal",
      body: { status },
    });
  }

  async getMembersByAffiliateCode(affiliateCode: string): Promise<Member[]> {
    const rows = await this.rest<any[]>(TABLES.members, {
      query: this.filter("referred_by_affiliate", affiliateCode),
    });
    return rows.map(memberFromRow);
  }
}
