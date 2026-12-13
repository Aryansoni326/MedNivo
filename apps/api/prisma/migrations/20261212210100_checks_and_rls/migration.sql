-- Database-level stock integrity invariants
ALTER TABLE "inventory_batches"
  ADD CONSTRAINT "chk_inventory_batches_qty_nonneg" CHECK ("qty" >= 0),
  ADD CONSTRAINT "chk_inventory_batches_reserved_nonneg" CHECK ("reserved_qty" >= 0),
  ADD CONSTRAINT "chk_inventory_batches_reserved_lte_qty" CHECK ("reserved_qty" <= "qty");

-- Supabase security hardening: enable Row Level Security on every table
-- with NO public policies so anon/authenticated PostgREST Data API cannot read/write data.
-- Server-side connections use the privileged database role (owner/service role).
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "pharmacies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "pharmacy_staff" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "inventory_batches" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "prescriptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "prescription_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "fulfilment_plans" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "fulfilment_plan_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "pharmacy_item_responses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reservations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reservation_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "orders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "agent_executions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "otp_codes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "platform_state" ENABLE ROW LEVEL SECURITY;
