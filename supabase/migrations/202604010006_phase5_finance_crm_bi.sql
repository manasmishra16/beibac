-- ============================================================================
-- BEIBAC Migration 0006: Phase 5 Finance, Invoices, CRM, Partnerships,
-- Suppliers & Business Intelligence
-- ============================================================================
-- Non-destructive migration reusing existing expenses, revenue_entries,
-- contacts, partners, suppliers, enquiries, and collaboration_requests.

-- 1. Extend `expenses` for complete financial ledger & audit-safe reversals
ALTER TABLE public.expenses
  ADD COLUMN IF NOT EXISTS transaction_ref TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'UPI'
    CHECK (payment_method IN ('CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER')),
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'PAID'
    CHECK (payment_status IN ('PAID', 'PENDING', 'PARTIAL', 'REVERSED')),
  ADD COLUMN IF NOT EXISTS contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reference_number TEXT,
  ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS recurrence_rule TEXT,
  ADD COLUMN IF NOT EXISTS reversed_of_id UUID REFERENCES public.expenses(id) ON DELETE SET NULL;

-- 2. Extend `revenue_entries` for complete income ledger & invoice linkage
ALTER TABLE public.revenue_entries
  ADD COLUMN IF NOT EXISTS transaction_ref TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'BANK_TRANSFER'
    CHECK (payment_method IN ('CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER')),
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'PAID'
    CHECK (payment_status IN ('PAID', 'PENDING', 'PARTIAL', 'REVERSED')),
  ADD COLUMN IF NOT EXISTS contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reference_number TEXT,
  ADD COLUMN IF NOT EXISTS reversed_of_id UUID REFERENCES public.revenue_entries(id) ON DELETE SET NULL;

-- 3. Extend `contacts` for full CRM (zero medical/sensitive disability fields)
ALTER TABLE public.contacts
  ADD COLUMN IF NOT EXISTS organisation TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS contact_category TEXT NOT NULL DEFAULT 'POTENTIAL_CUSTOMER'
    CHECK (contact_category IN (
      'INDIVIDUAL_CUSTOMER',
      'ORGANISATION',
      'RETAIL_PARTNER',
      'SUPPLIER',
      'VOLUNTEER',
      'POTENTIAL_CUSTOMER',
      'INSTITUTIONAL'
    )),
  ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'Manual',
  ADD COLUMN IF NOT EXISTS comm_preference TEXT DEFAULT 'Email',
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS follow_up_date DATE,
  ADD COLUMN IF NOT EXISTS merged_into_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.contact_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'Note',
  summary TEXT NOT NULL,
  interaction_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 4. Extend `enquiries` for CRM inbox workflow & conversions
ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS crm_status TEXT NOT NULL DEFAULT 'NEW'
    CHECK (crm_status IN ('NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CONVERTED', 'CLOSED', 'SPAM')),
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'MEDIUM'
    CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
  ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS follow_up_date DATE,
  ADD COLUMN IF NOT EXISTS converted_contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS converted_project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL;

-- 5. Extend `partners` for Partnership & Collaboration Pipeline
ALTER TABLE public.partners
  ADD COLUMN IF NOT EXISTS pipeline_stage TEXT NOT NULL DEFAULT 'NEW_OPPORTUNITY'
    CHECK (pipeline_stage IN (
      'NEW_OPPORTUNITY',
      'INITIAL_CONTACT',
      'MEETING_SCHEDULED',
      'PROPOSAL_SENT',
      'NEGOTIATION',
      'CONFIRMED',
      'ACTIVE',
      'COMPLETED',
      'DECLINED'
    )),
  ADD COLUMN IF NOT EXISTS contact_person TEXT,
  ADD COLUMN IF NOT EXISTS contact_email TEXT,
  ADD COLUMN IF NOT EXISTS expected_value NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS mou_expiry_date DATE,
  ADD COLUMN IF NOT EXISTS follow_up_date DATE,
  ADD COLUMN IF NOT EXISTS proposal_summary TEXT,
  ADD COLUMN IF NOT EXISTS meeting_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS linked_project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS linked_event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS source_collaboration_request_id UUID REFERENCES public.collaboration_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS workflow_status public.workflow_status NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN IF NOT EXISTS public_summary TEXT;

-- 6. Extend `suppliers` & add `supplier_purchases`
ALTER TABLE public.suppliers
  ADD COLUMN IF NOT EXISTS supplier_type TEXT NOT NULL DEFAULT 'FABRIC_SUPPLIER'
    CHECK (supplier_type IN (
      'FABRIC_SUPPLIER',
      'TAILOR',
      'EMBROIDERY_ARTISAN',
      'PACKAGING_SUPPLIER',
      'MANUFACTURING_PARTNER',
      'LOGISTICS_PROVIDER'
    )),
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS payment_terms TEXT,
  ADD COLUMN IF NOT EXISTS outstanding_balance NUMERIC(14,2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.supplier_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  record_type TEXT NOT NULL DEFAULT 'PURCHASE' CHECK (record_type IN ('QUOTATION', 'PURCHASE', 'PAYMENT')),
  description TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PARTIAL', 'PAID', 'CANCELLED')),
  record_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reference_number TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 7. Invoices, Line Items & Atomic Payments
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_address TEXT,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED')),
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  currency TEXT NOT NULL DEFAULT 'INR',
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  tax_enabled BOOLEAN NOT NULL DEFAULT false,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  balance_due NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (balance_due >= 0),
  notes TEXT,
  terms TEXT,
  credit_note_of_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.invoice_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  line_total NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (line_total >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.invoice_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL DEFAULT 'UPI'
    CHECK (payment_method IN ('CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER')),
  reference_number TEXT,
  idempotency_key TEXT UNIQUE,
  is_advance BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  revenue_entry_id UUID REFERENCES public.revenue_entries(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Link revenue_entries optionally back to invoice to prevent double-counting
ALTER TABLE public.revenue_entries
  ADD COLUMN IF NOT EXISTS invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL;

DROP TRIGGER IF EXISTS trg_invoices_updated_at ON public.invoices;
CREATE TRIGGER trg_invoices_updated_at BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Atomic Invoice Payment RPC (prevents duplicate payment & race conditions)
CREATE OR REPLACE FUNCTION public.record_invoice_payment(
  p_invoice_id UUID,
  p_amount NUMERIC(14,2),
  p_payment_method TEXT,
  p_payment_date DATE,
  p_reference_number TEXT,
  p_idempotency_key TEXT,
  p_is_advance BOOLEAN,
  p_notes TEXT,
  p_actor_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv public.invoices%ROWTYPE;
  v_new_paid NUMERIC(14,2);
  v_new_balance NUMERIC(14,2);
  v_new_status TEXT;
  v_rev_id UUID;
  v_pay_id UUID;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.';
  END IF;

  -- Idempotency check (duplicate payment prevention)
  IF p_idempotency_key IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.invoice_payments WHERE idempotency_key = p_idempotency_key
  ) THEN
    RAISE EXCEPTION 'Duplicate payment detected for this reference/idempotency key.';
  END IF;

  -- Lock invoice row for atomic update
  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invoice not found.';
  END IF;

  IF v_inv.status = 'CANCELLED' THEN
    RAISE EXCEPTION 'Cannot record payment against a cancelled invoice.';
  END IF;

  IF p_amount > v_inv.balance_due THEN
    RAISE EXCEPTION 'Payment amount (%) exceeds outstanding balance (%).', p_amount, v_inv.balance_due;
  END IF;

  v_new_paid := ROUND(v_inv.paid_amount + p_amount, 2);
  v_new_balance := ROUND(v_inv.total_amount - v_new_paid, 2);
  IF v_new_balance <= 0 THEN
    v_new_balance := 0;
    v_new_status := 'PAID';
  ELSE
    v_new_status := 'PARTIALLY_PAID';
  END IF;

  -- Create corresponding received revenue ledger entry linked to invoice
  INSERT INTO public.revenue_entries (
    project_id, event_id, invoice_id, contact_id,
    source, category, amount, currency, received_on,
    payment_method, payment_status, reference_number, notes, created_by
  ) VALUES (
    v_inv.project_id, v_inv.event_id, v_inv.id, v_inv.contact_id,
    v_inv.customer_name, 'Invoice Payment', p_amount, v_inv.currency, p_payment_date,
    p_payment_method, 'PAID', p_reference_number,
    COALESCE(p_notes, 'Payment for ' || v_inv.invoice_number), p_actor_id
  )
  RETURNING id INTO v_rev_id;

  INSERT INTO public.invoice_payments (
    invoice_id, amount, payment_date, payment_method, reference_number,
    idempotency_key, is_advance, notes, revenue_entry_id, created_by
  ) VALUES (
    v_inv.id, p_amount, p_payment_date, p_payment_method, p_reference_number,
    p_idempotency_key, p_is_advance, p_notes, v_rev_id, p_actor_id
  )
  RETURNING id INTO v_pay_id;

  UPDATE public.invoices
  SET paid_amount = v_new_paid,
      balance_due = v_new_balance,
      status = v_new_status,
      updated_by = p_actor_id,
      updated_at = timezone('utc', now())
  WHERE id = v_inv.id;

  RETURN jsonb_build_object(
    'payment_id', v_pay_id,
    'revenue_entry_id', v_rev_id,
    'paid_amount', v_new_paid,
    'balance_due', v_new_balance,
    'status', v_new_status
  );
END;
$$;

-- 8. Row Level Security & Strict Least-Privilege Grants (SUPER_ADMIN & ADMIN ONLY)
ALTER TABLE public.contact_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contact_interactions_admin" ON public.contact_interactions
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "supplier_purchases_admin" ON public.supplier_purchases
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "invoices_admin" ON public.invoices
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "invoice_line_items_admin" ON public.invoice_line_items
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

CREATE POLICY "invoice_payments_admin" ON public.invoice_payments
  FOR ALL USING (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['SUPER_ADMIN','ADMIN']::public.app_role[]));

REVOKE ALL ON TABLE
  public.contact_interactions,
  public.supplier_purchases,
  public.invoices,
  public.invoice_line_items,
  public.invoice_payments
FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.contact_interactions,
  public.supplier_purchases,
  public.invoices,
  public.invoice_line_items,
  public.invoice_payments
TO authenticated;

GRANT ALL ON TABLE
  public.contact_interactions,
  public.supplier_purchases,
  public.invoices,
  public.invoice_line_items,
  public.invoice_payments
TO service_role;

GRANT EXECUTE ON FUNCTION public.record_invoice_payment(
  UUID, NUMERIC, TEXT, DATE, TEXT, TEXT, BOOLEAN, TEXT, UUID
) TO authenticated, service_role;

-- Indexes for fast Finance & CRM queries
CREATE INDEX IF NOT EXISTS idx_invoices_status_due ON public.invoices(status, due_date, deleted_at);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(incurred_on DESC, deleted_at);
CREATE INDEX IF NOT EXISTS idx_revenue_date ON public.revenue_entries(received_on DESC, deleted_at);
CREATE INDEX IF NOT EXISTS idx_partners_stage ON public.partners(pipeline_stage, deleted_at);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON public.contacts(lower(email), deleted_at);
