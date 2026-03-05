-- Migration: Create audit_log table
-- Description: Stores audit trail for all entity changes in the system

CREATE TABLE IF NOT EXISTS audit_log (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(50) NOT NULL,
  entity_id UUID NOT NULL,
  action VARCHAR(50) NOT NULL,
  user_type VARCHAR(20) NOT NULL,
  user_id VARCHAR(100),
  changes JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity_type ON audit_log(entity_type);
CREATE INDEX IF NOT EXISTS idx_audit_log_user ON audit_log(user_type, user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log(action);

-- GIN index for JSONB changes column for efficient JSON queries
CREATE INDEX IF NOT EXISTS idx_audit_log_changes ON audit_log USING GIN (changes);

-- Comments for documentation
COMMENT ON TABLE audit_log IS 'Audit trail for tracking all entity changes in the system';
COMMENT ON COLUMN audit_log.log_id IS 'Unique identifier for the audit log entry';
COMMENT ON COLUMN audit_log.entity_type IS 'Type of entity (e.g., room, booking, pricing_rule)';
COMMENT ON COLUMN audit_log.entity_id IS 'ID of the entity that was changed';
COMMENT ON COLUMN audit_log.action IS 'Action performed (e.g., create, update, delete)';
COMMENT ON COLUMN audit_log.user_type IS 'Type of user (e.g., customer, staff, system)';
COMMENT ON COLUMN audit_log.user_id IS 'ID of the user who performed the action';
COMMENT ON COLUMN audit_log.changes IS 'JSON object containing the changes made';
COMMENT ON COLUMN audit_log.created_at IS 'Timestamp when the action was performed';
