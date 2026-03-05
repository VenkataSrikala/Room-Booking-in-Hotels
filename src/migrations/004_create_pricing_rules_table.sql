-- Migration: Create pricing_rules table
-- Description: Stores dynamic pricing rules for different room types and date ranges

CREATE TABLE IF NOT EXISTS pricing_rules (
  rule_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_type VARCHAR(50) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  adjustment_type VARCHAR(20) NOT NULL,
  adjustment_value DECIMAL(10, 2) NOT NULL CHECK (adjustment_value > 0),
  priority INTEGER NOT NULL DEFAULT 0 CHECK (priority >= 0),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Constraints
  CONSTRAINT check_date_range CHECK (end_date >= start_date),
  CONSTRAINT check_adjustment_type CHECK (adjustment_type IN ('percentage', 'fixed'))
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_pricing_rules_dates ON pricing_rules(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_room_type ON pricing_rules(room_type);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_room_type_dates ON pricing_rules(room_type, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_priority ON pricing_rules(priority DESC);

-- Comments for documentation
COMMENT ON TABLE pricing_rules IS 'Dynamic pricing rules for room types based on date ranges';
COMMENT ON COLUMN pricing_rules.rule_id IS 'Unique identifier for the pricing rule';
COMMENT ON COLUMN pricing_rules.room_type IS 'Type of room this rule applies to';
COMMENT ON COLUMN pricing_rules.start_date IS 'Start date of the pricing rule period';
COMMENT ON COLUMN pricing_rules.end_date IS 'End date of the pricing rule period';
COMMENT ON COLUMN pricing_rules.adjustment_type IS 'Type of adjustment: percentage or fixed amount';
COMMENT ON COLUMN pricing_rules.adjustment_value IS 'Value of the adjustment (percentage or fixed amount)';
COMMENT ON COLUMN pricing_rules.priority IS 'Priority of the rule (higher values take precedence)';
COMMENT ON COLUMN pricing_rules.description IS 'Description of the pricing rule (e.g., "Festival Season", "Peak Holiday")';
