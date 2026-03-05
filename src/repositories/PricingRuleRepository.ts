import { query } from '../db/pool';
import { PricingRule } from '../models/PricingRule';

/**
 * PricingRuleRepository - Data access layer for pricing rule management
 * Implements CRUD operations for dynamic pricing rules
 */
export class PricingRuleRepository {
  /**
   * Add a new pricing rule
   * @param rule - Pricing rule details
   * @returns Created pricing rule with generated ID
   */
  async addPricingRule(rule: Omit<PricingRule, 'ruleId'>): Promise<PricingRule> {
    const result = await query(
      `INSERT INTO pricing_rules (
        room_type, start_date, end_date, adjustment_type,
        adjustment_value, priority, description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING 
        rule_id as "ruleId",
        room_type as "roomType",
        start_date as "startDate",
        end_date as "endDate",
        adjustment_type as "adjustmentType",
        adjustment_value as "adjustmentValue",
        priority,
        description,
        created_at as "createdAt",
        updated_at as "updatedAt"`,
      [
        rule.roomType,
        rule.startDate,
        rule.endDate,
        rule.adjustmentType,
        rule.adjustmentValue,
        rule.priority,
        rule.description,
      ]
    );

    return result.rows[0];
  }

  /**
   * Update an existing pricing rule
   * @param ruleId - Rule ID to update
   * @param updates - Partial pricing rule data to update
   * @returns Updated pricing rule
   */
  async updatePricingRule(
    ruleId: string,
    updates: Partial<Omit<PricingRule, 'ruleId'>>
  ): Promise<PricingRule> {
    // Build dynamic update query based on provided fields
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.roomType !== undefined) {
      fields.push(`room_type = $${paramIndex++}`);
      values.push(updates.roomType);
    }
    if (updates.startDate !== undefined) {
      fields.push(`start_date = $${paramIndex++}`);
      values.push(updates.startDate);
    }
    if (updates.endDate !== undefined) {
      fields.push(`end_date = $${paramIndex++}`);
      values.push(updates.endDate);
    }
    if (updates.adjustmentType !== undefined) {
      fields.push(`adjustment_type = $${paramIndex++}`);
      values.push(updates.adjustmentType);
    }
    if (updates.adjustmentValue !== undefined) {
      fields.push(`adjustment_value = $${paramIndex++}`);
      values.push(updates.adjustmentValue);
    }
    if (updates.priority !== undefined) {
      fields.push(`priority = $${paramIndex++}`);
      values.push(updates.priority);
    }
    if (updates.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(updates.description);
    }

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    // Always update the updated_at timestamp
    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(ruleId);

    const result = await query(
      `UPDATE pricing_rules
       SET ${fields.join(', ')}
       WHERE rule_id = $${paramIndex}
       RETURNING 
         rule_id as "ruleId",
         room_type as "roomType",
         start_date as "startDate",
         end_date as "endDate",
         adjustment_type as "adjustmentType",
         adjustment_value as "adjustmentValue",
         priority,
         description,
         created_at as "createdAt",
         updated_at as "updatedAt"`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error(`Pricing rule with ID ${ruleId} not found`);
    }

    return result.rows[0];
  }

  /**
   * Delete a pricing rule
   * @param ruleId - Rule ID to delete
   * @returns True if deleted successfully
   */
  async deletePricingRule(ruleId: string): Promise<boolean> {
    const result = await query(
      'DELETE FROM pricing_rules WHERE rule_id = $1 RETURNING rule_id',
      [ruleId]
    );

    if (result.rows.length === 0) {
      throw new Error(`Pricing rule with ID ${ruleId} not found`);
    }

    return true;
  }

  /**
   * Get pricing rules for a specific room type and date range
   * Returns rules ordered by priority (highest first)
   * 
   * @param roomType - Room type to filter by
   * @param startDate - Start date of the range
   * @param endDate - End date of the range
   * @returns Array of pricing rules matching the criteria, ordered by priority
   */
  async getPricingRulesForDateRange(
    roomType: string,
    startDate: Date,
    endDate: Date
  ): Promise<PricingRule[]> {
    // Find rules that overlap with the requested date range
    // A rule overlaps if: (rule.startDate < requestedEndDate) AND (rule.endDate >= requestedStartDate)
    const result = await query(
      `SELECT 
         rule_id as "ruleId",
         room_type as "roomType",
         start_date as "startDate",
         end_date as "endDate",
         adjustment_type as "adjustmentType",
         adjustment_value as "adjustmentValue",
         priority,
         description,
         created_at as "createdAt",
         updated_at as "updatedAt"
       FROM pricing_rules
       WHERE room_type = $1
         AND start_date < $3
         AND end_date >= $2
       ORDER BY priority DESC, created_at DESC`,
      [roomType, startDate, endDate]
    );

    return result.rows;
  }

  /**
   * Get a single pricing rule by ID
   * @param ruleId - Rule ID to retrieve
   * @returns Pricing rule or null if not found
   */
  async getPricingRule(ruleId: string): Promise<PricingRule | null> {
    const result = await query(
      `SELECT 
         rule_id as "ruleId",
         room_type as "roomType",
         start_date as "startDate",
         end_date as "endDate",
         adjustment_type as "adjustmentType",
         adjustment_value as "adjustmentValue",
         priority,
         description,
         created_at as "createdAt",
         updated_at as "updatedAt"
       FROM pricing_rules
       WHERE rule_id = $1`,
      [ruleId]
    );

    return result.rows[0] || null;
  }

  /**
   * List all pricing rules with optional filtering
   * @param filters - Optional filters for room type
   * @returns Array of pricing rules
   */
  async listPricingRules(filters: { roomType?: string } = {}): Promise<PricingRule[]> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (filters.roomType) {
      conditions.push(`room_type = $${paramIndex++}`);
      values.push(filters.roomType);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT 
         rule_id as "ruleId",
         room_type as "roomType",
         start_date as "startDate",
         end_date as "endDate",
         adjustment_type as "adjustmentType",
         adjustment_value as "adjustmentValue",
         priority,
         description,
         created_at as "createdAt",
         updated_at as "updatedAt"
       FROM pricing_rules
       ${whereClause}
       ORDER BY priority DESC, start_date ASC`,
      values
    );

    return result.rows;
  }
}

export default new PricingRuleRepository();
