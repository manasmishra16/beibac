-- ============================================================================
-- PHASE 6 — BEIBAC PRODUCT STUDIO, INVENTORY, MANUFACTURING, ORDERS,
-- DESIGN ARCHIVE, DIGITAL PASSPORT, EXHIBITION POS & ANALYTICS
-- Non-destructive migration reusing existing collections/products/finance/CRM.
-- ============================================================================

-- 1. Extend Collections & Products
ALTER TABLE public.collections
  ADD COLUMN IF NOT EXISTS season TEXT,
  ADD COLUMN IF NOT EXISTS scheduled_publish_at TIMESTAMPTZ;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS sku TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS subcategory TEXT,
  ADD COLUMN IF NOT EXISTS fabric_composition TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS available_colors TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS size_options TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS adaptive_attributes TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS customisation_options TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS video_urls TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  ADD COLUMN IF NOT EXISTS show_price_publicly BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS seo_title TEXT,
  ADD COLUMN IF NOT EXISTS seo_description TEXT,
  ADD COLUMN IF NOT EXISTS before_image_url TEXT,
  ADD COLUMN IF NOT EXISTS before_image_caption TEXT,
  ADD COLUMN IF NOT EXISTS after_image_url TEXT,
  ADD COLUMN IF NOT EXISTS after_image_caption TEXT,
  ADD COLUMN IF NOT EXISTS passport_code TEXT UNIQUE;

-- Backfill passport codes for existing products safely
UPDATE public.products
SET passport_code = 'BEIBAC-DPP-' || UPPER(SUBSTRING(REPLACE(id::TEXT, '-', '') FROM 1 FOR 8))
WHERE passport_code IS NULL;

-- 2. Strictly Private Product Costing & Margin Table (NEVER exposed publicly)
CREATE TABLE IF NOT EXISTS public.product_private_costing (
  product_id UUID PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  fabric_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (fabric_cost >= 0),
  accessories_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (accessories_cost >= 0),
  labour_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (labour_cost >= 0),
  embroidery_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (embroidery_cost >= 0),
  packaging_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (packaging_cost >= 0),
  transport_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (transport_cost >= 0),
  overhead_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (overhead_cost >= 0),
  units_per_batch INTEGER NOT NULL DEFAULT 1 CHECK (units_per_batch > 0),
  total_manufacturing_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_manufacturing_cost >= 0),
  cost_per_unit NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (cost_per_unit >= 0),
  internal_notes TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 3. Product Design Archive & Development History
CREATE TABLE IF NOT EXISTS public.product_design_archive (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  stage TEXT NOT NULL DEFAULT 'SKETCH'
    CHECK (stage IN ('SKETCH', 'PROTOTYPE', 'REVISION', 'FINAL_PHOTO', 'LAUNCH_HISTORY')),
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  revision_number INTEGER NOT NULL DEFAULT 1,
  recorded_on DATE NOT NULL DEFAULT CURRENT_DATE,
  linked_event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  linked_milestone_id UUID REFERENCES public.milestones(id) ON DELETE SET NULL,
  visibility public.record_visibility NOT NULL DEFAULT 'PRIVATE',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 4. Inventory Tracking on product_variants + Immutable Stock Movement Ledger
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS opening_stock INTEGER NOT NULL DEFAULT 0 CHECK (opening_stock >= 0),
  ADD COLUMN IF NOT EXISTS stock_received INTEGER NOT NULL DEFAULT 0 CHECK (stock_received >= 0),
  ADD COLUMN IF NOT EXISTS reserved_stock INTEGER NOT NULL DEFAULT 0 CHECK (reserved_stock >= 0),
  ADD COLUMN IF NOT EXISTS available_stock INTEGER NOT NULL DEFAULT 0 CHECK (available_stock >= 0),
  ADD COLUMN IF NOT EXISTS damaged_stock INTEGER NOT NULL DEFAULT 0 CHECK (damaged_stock >= 0),
  ADD COLUMN IF NOT EXISTS returned_stock INTEGER NOT NULL DEFAULT 0 CHECK (returned_stock >= 0),
  ADD COLUMN IF NOT EXISTS sold_stock INTEGER NOT NULL DEFAULT 0 CHECK (sold_stock >= 0),
  ADD COLUMN IF NOT EXISTS min_stock_threshold INTEGER NOT NULL DEFAULT 3 CHECK (min_stock_threshold >= 0),
  ADD COLUMN IF NOT EXISTS storage_location TEXT NOT NULL DEFAULT 'New Delhi Studio',
  ADD COLUMN IF NOT EXISTS unit_price NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS barcode_value TEXT UNIQUE;

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL
    CHECK (movement_type IN (
      'OPENING', 'RECEIVED', 'PRODUCTION_IN', 'RESERVED', 'RELEASED',
      'SOLD', 'RETURNED_RESTOCK', 'RETURNED_DAMAGED', 'DAMAGED', 'ADJUSTMENT'
    )),
  quantity_delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  reference_type TEXT,
  reference_id UUID,
  idempotency_key TEXT UNIQUE,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_inv_movements_variant ON public.inventory_movements(variant_id, created_at DESC);

-- 5. Raw Material Management
CREATE TABLE IF NOT EXISTS public.raw_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  sku TEXT UNIQUE,
  category TEXT NOT NULL DEFAULT 'FABRIC'
    CHECK (category IN ('FABRIC', 'THREAD', 'ZIPPER', 'BUTTON', 'ELASTIC', 'EMBROIDERY', 'HANDMADE_ACCESSORY', 'PACKAGING')),
  unit TEXT NOT NULL DEFAULT 'METRES'
    CHECK (unit IN ('METRES', 'CENTIMETRES', 'KILOGRAMS', 'PIECES')),
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  quantity_on_hand NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  reorder_threshold NUMERIC(12,3) NOT NULL DEFAULT 5 CHECK (reorder_threshold >= 0),
  storage_location TEXT NOT NULL DEFAULT 'New Delhi Studio',
  last_purchase_date DATE,
  notes TEXT,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.raw_material_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id UUID NOT NULL REFERENCES public.raw_materials(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
  unit_cost NUMERIC(12,2) NOT NULL CHECK (unit_cost >= 0),
  total_cost NUMERIC(12,2) NOT NULL CHECK (total_cost >= 0),
  purchase_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expense_id UUID REFERENCES public.expenses(id) ON DELETE SET NULL,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 6. Manufacturing Workspace (Production Batches + Material Allocation)
CREATE TABLE IF NOT EXISTS public.production_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code TEXT NOT NULL UNIQUE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  stage TEXT NOT NULL DEFAULT 'DESIGN'
    CHECK (stage IN (
      'DESIGN', 'APPROVED', 'MATERIAL_ALLOCATION', 'CUTTING',
      'STITCHING', 'EMBROIDERY', 'QUALITY_INSPECTION', 'PACKAGING', 'COMPLETED'
    )),
  assigned_artisan TEXT,
  planned_quantity INTEGER NOT NULL CHECK (planned_quantity > 0),
  completed_quantity INTEGER NOT NULL DEFAULT 0 CHECK (completed_quantity >= 0),
  defect_quantity INTEGER NOT NULL DEFAULT 0 CHECK (defect_quantity >= 0),
  labour_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (labour_cost >= 0),
  material_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (material_cost >= 0),
  deadline DATE,
  completed_at TIMESTAMPTZ,
  inventory_posted BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.production_material_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.production_batches(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES public.raw_materials(id) ON DELETE RESTRICT,
  planned_qty NUMERIC(12,3) NOT NULL CHECK (planned_qty > 0),
  actual_qty NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (actual_qty >= 0),
  unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 7. Quality Control Inspections
CREATE TABLE IF NOT EXISTS public.qc_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID REFERENCES public.production_batches(id) ON DELETE SET NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  inspector_name TEXT NOT NULL,
  inspection_date DATE NOT NULL DEFAULT CURRENT_DATE,
  checklist JSONB NOT NULL DEFAULT '{}'::jsonb,
  units_inspected INTEGER NOT NULL CHECK (units_inspected > 0),
  units_passed INTEGER NOT NULL DEFAULT 0 CHECK (units_passed >= 0),
  units_failed INTEGER NOT NULL DEFAULT 0 CHECK (units_failed >= 0),
  status TEXT NOT NULL DEFAULT 'PASSED' CHECK (status IN ('PASSED', 'FAILED', 'REWORK_REQUIRED')),
  rework_instructions TEXT,
  defect_photo_urls TEXT[] NOT NULL DEFAULT '{}',
  final_approved BOOLEAN NOT NULL DEFAULT false,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 8. Order Management (Offline, Exhibition POS, Instagram, WhatsApp, Direct)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL DEFAULT 'DIRECT'
    CHECK (channel IN ('OFFLINE', 'EXHIBITION', 'INSTAGRAM', 'WHATSAPP', 'DIRECT')),
  status TEXT NOT NULL DEFAULT 'NEW'
    CHECK (status IN (
      'NEW', 'CONFIRMED', 'AWAITING_PAYMENT', 'IN_PRODUCTION',
      'READY', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'
    )),
  contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  customer_consent BOOLEAN NOT NULL DEFAULT false,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  invoice_id UUID UNIQUE REFERENCES public.invoices(id) ON DELETE SET NULL,
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  advance_paid NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (advance_paid >= 0),
  balance_due NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (balance_due >= 0),
  delivery_address TEXT,
  expected_delivery DATE,
  delivered_at TIMESTAMPTZ,
  tracking_reference TEXT,
  customisation_notes TEXT,
  internal_notes TEXT,
  stock_deducted BOOLEAN NOT NULL DEFAULT false,
  idempotency_key TEXT UNIQUE,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  sku TEXT,
  title TEXT NOT NULL,
  variant_label TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  fulfilled_quantity INTEGER NOT NULL DEFAULT 0 CHECK (fulfilled_quantity >= 0),
  returned_quantity INTEGER NOT NULL DEFAULT 0 CHECK (returned_quantity >= 0),
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  line_total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (line_total >= 0)
);

-- 9. Confidential Custom Clothing Orders (No medical diagnoses stored)
CREATE TABLE IF NOT EXISTS public.custom_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_ref TEXT NOT NULL UNIQUE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  measurements JSONB NOT NULL DEFAULT '{}'::jsonb,
  preferred_fitting TEXT,
  fabric_selection TEXT,
  color_preferences TEXT,
  closure_preferences TEXT,
  alterations TEXT,
  reference_design_urls TEXT[] NOT NULL DEFAULT '{}',
  trial_date DATE,
  delivery_deadline DATE,
  customer_approved BOOLEAN NOT NULL DEFAULT false,
  consent_given BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'CONSULTATION'
    CHECK (status IN ('CONSULTATION', 'MEASURED', 'CUTTING', 'TRIAL', 'ALTERATIONS', 'APPROVED', 'COMPLETED')),
  internal_notes TEXT,
  deleted_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 10. Product Customer Feedback
CREATE TABLE IF NOT EXISTS public.product_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  satisfaction_rating INTEGER NOT NULL CHECK (satisfaction_rating BETWEEN 1 AND 5),
  comfort_observations TEXT NOT NULL DEFAULT '',
  requested_improvements TEXT NOT NULL DEFAULT '',
  general_notes TEXT,
  consent_given BOOLEAN NOT NULL DEFAULT true,
  recorded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- ============================================================================
-- ATOMIC DATABASE FUNCTIONS (Inventory, Production Completion, Order Stock)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.apply_inventory_movement(
  p_variant_id UUID,
  p_movement_type TEXT,
  p_quantity_delta INTEGER,
  p_reference_type TEXT DEFAULT NULL,
  p_reference_id UUID DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.product_variants%ROWTYPE;
  v_new_available INTEGER;
  v_mov_id UUID;
BEGIN
  IF p_idempotency_key IS NOT NULL THEN
    IF EXISTS (SELECT 1 FROM public.inventory_movements WHERE idempotency_key = p_idempotency_key) THEN
      RAISE EXCEPTION 'DUPLICATE_MOVEMENT: Inventory movement already applied for key %', p_idempotency_key;
    END IF;
  END IF;

  SELECT * INTO v_row FROM public.product_variants WHERE id = p_variant_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Variant not found';
  END IF;

  v_new_available := v_row.available_stock + p_quantity_delta;
  IF v_new_available < 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK: Available stock (%) is less than requested deduction (%)',
      v_row.available_stock, ABS(p_quantity_delta);
  END IF;

  UPDATE public.product_variants
  SET
    available_stock = v_new_available,
    opening_stock = CASE WHEN p_movement_type = 'OPENING' THEN opening_stock + GREATEST(p_quantity_delta, 0) ELSE opening_stock END,
    stock_received = CASE WHEN p_movement_type IN ('RECEIVED', 'PRODUCTION_IN') THEN stock_received + GREATEST(p_quantity_delta, 0) ELSE stock_received END,
    reserved_stock = CASE
      WHEN p_movement_type = 'RESERVED' THEN reserved_stock + ABS(p_quantity_delta)
      WHEN p_movement_type = 'RELEASED' THEN GREATEST(0, reserved_stock - ABS(p_quantity_delta))
      ELSE reserved_stock
    END,
    sold_stock = CASE WHEN p_movement_type = 'SOLD' THEN sold_stock + ABS(p_quantity_delta) ELSE sold_stock END,
    returned_stock = CASE WHEN p_movement_type IN ('RETURNED_RESTOCK', 'RETURNED_DAMAGED') THEN returned_stock + ABS(p_quantity_delta) ELSE returned_stock END,
    damaged_stock = CASE WHEN p_movement_type IN ('DAMAGED', 'RETURNED_DAMAGED') THEN damaged_stock + ABS(p_quantity_delta) ELSE damaged_stock END,
    is_available = (v_new_available > 0)
  WHERE id = p_variant_id;

  INSERT INTO public.inventory_movements (
    variant_id, movement_type, quantity_delta, balance_after,
    reference_type, reference_id, idempotency_key, notes, created_by
  ) VALUES (
    p_variant_id, p_movement_type, p_quantity_delta, v_new_available,
    p_reference_type, p_reference_id, p_idempotency_key, p_notes, p_actor_id
  )
  RETURNING id INTO v_mov_id;

  RETURN jsonb_build_object(
    'movement_id', v_mov_id,
    'variant_id', p_variant_id,
    'available_stock', v_new_available
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_production_batch(
  p_batch_id UUID,
  p_completed_qty INTEGER,
  p_defect_qty INTEGER DEFAULT 0,
  p_actor_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_batch public.production_batches%ROWTYPE;
  v_qc_approved BOOLEAN;
  v_inv_res JSONB := '{}'::jsonb;
BEGIN
  SELECT * INTO v_batch FROM public.production_batches WHERE id = p_batch_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Production batch not found';
  END IF;

  IF v_batch.inventory_posted THEN
    RAISE EXCEPTION 'BATCH_ALREADY_COMPLETED: Finished inventory was already posted for batch %', v_batch.batch_code;
  END IF;

  -- Verify at least one approved QC inspection exists for this batch
  SELECT EXISTS (
    SELECT 1 FROM public.qc_inspections
    WHERE batch_id = p_batch_id AND final_approved = true AND status = 'PASSED' AND units_passed > 0
  ) INTO v_qc_approved;

  IF NOT v_qc_approved THEN
    RAISE EXCEPTION 'QC_APPROVAL_REQUIRED: Passed & approved Quality Control inspection is required before adding units to saleable inventory.';
  END IF;

  IF p_completed_qty > 0 AND v_batch.variant_id IS NOT NULL THEN
    v_inv_res := public.apply_inventory_movement(
      v_batch.variant_id,
      'PRODUCTION_IN',
      p_completed_qty,
      'production_batches',
      p_batch_id,
      'batch-complete-' || p_batch_id::TEXT,
      'Completed production batch ' || v_batch.batch_code,
      p_actor_id
    );
  END IF;

  UPDATE public.production_batches
  SET
    stage = 'COMPLETED',
    completed_quantity = p_completed_qty,
    defect_quantity = GREATEST(0, p_defect_qty),
    completed_at = timezone('utc', now()),
    inventory_posted = true,
    updated_at = timezone('utc', now())
  WHERE id = p_batch_id;

  RETURN jsonb_build_object(
    'batch_id', p_batch_id,
    'batch_code', v_batch.batch_code,
    'completed_quantity', p_completed_qty,
    'inventory', v_inv_res
  );
END;
$$;

-- ============================================================================
-- STRICT ROW LEVEL SECURITY & LEAST-PRIVILEGE GRANTS
-- ============================================================================

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'product_private_costing',
    'product_design_archive',
    'inventory_movements',
    'raw_materials',
    'raw_material_purchases',
    'production_batches',
    'production_material_allocations',
    'qc_inspections',
    'orders',
    'order_items',
    'custom_orders',
    'product_feedback'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', tbl);
    EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "phase6_admin_full_%s" ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "phase6_admin_full_%s" ON public.%I FOR ALL USING (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY[''SUPER_ADMIN'',''ADMIN'']::public.app_role[]))',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Allow editors/team members read access to non-financial design archive & QC
CREATE POLICY "phase6_staff_read_design_archive" ON public.product_design_archive
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['EDITOR','TEAM_MEMBER']::public.app_role[]));

CREATE POLICY "phase6_staff_read_qc" ON public.qc_inspections
  FOR SELECT USING (public.has_any_role(auth.uid(), ARRAY['EDITOR','TEAM_MEMBER']::public.app_role[]));

-- Grant RPC execution to authenticated & service_role (server-side API routes also enforce RBAC)
REVOKE ALL ON FUNCTION public.apply_inventory_movement(UUID, TEXT, INTEGER, TEXT, UUID, TEXT, TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_inventory_movement(UUID, TEXT, INTEGER, TEXT, UUID, TEXT, TEXT, UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.complete_production_batch(UUID, INTEGER, INTEGER, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_production_batch(UUID, INTEGER, INTEGER, UUID) TO authenticated, service_role;
