import { PriceBreakdown, PriceAdjustment, PricingRule } from '../models/PricingRule';
import pricingRuleRepository from '../repositories/PricingRuleRepository';
import roomRepository from '../repositories/RoomRepository';

/**
 * PricingEngine - Business logic for calculating room prices with dynamic pricing rules
 * Implements price calculation with rule-based adjustments
 */
export class PricingEngine {
  /**
   * Calculate price for a room type over a date range
   * Applies pricing rules based on date range and room type
   * 
   * @param roomType - Type of room to price
   * @param checkInDate - Start date of the booking
   * @param checkOutDate - End date of the booking
   * @param basePrice - Optional base price (if not provided, fetched from room inventory)
   * @returns Detailed price breakdown with adjustments
   */
  async calculatePrice(
    roomType: string,
    checkInDate: Date,
    checkOutDate: Date,
    basePrice?: number
  ): Promise<PriceBreakdown> {
    // Validate dates
    if (checkOutDate <= checkInDate) {
      throw new Error('Check-out date must be after check-in date');
    }

    // Get base price if not provided
    let roomBasePrice = basePrice;
    if (roomBasePrice === undefined) {
      // Find a room of this type to get the base price
      const rooms = await roomRepository.listRooms({ roomType });
      if (rooms.length === 0) {
        throw new Error(`No rooms found for room type: ${roomType}`);
      }
      roomBasePrice = rooms[0].basePrice;
    }

    // Fetch pricing rules for the date range and room type
    const pricingRules = await pricingRuleRepository.getPricingRulesForDateRange(
      roomType,
      checkInDate,
      checkOutDate
    );

    // Calculate price for each night
    const adjustments: PriceAdjustment[] = [];
    let totalPrice = 0;

    // Iterate through each night in the date range
    const currentDate = new Date(checkInDate);
    const endDate = new Date(checkOutDate);
    let nightCount = 0;

    while (currentDate < endDate) {
      nightCount++;
      let nightPrice = roomBasePrice;

      // Find the highest priority rule that applies to this date
      const applicableRule = this.findApplicableRule(currentDate, pricingRules);

      if (applicableRule) {
        // Apply the pricing rule adjustment
        const adjustment = this.applyPricingRule(
          roomBasePrice,
          applicableRule,
          new Date(currentDate)
        );
        adjustments.push(adjustment);
        nightPrice = roomBasePrice + adjustment.appliedAmount;
      }

      totalPrice += nightPrice;
      currentDate.setDate(currentDate.getDate() + 1);
    }

    const pricePerNight = nightCount > 0 ? totalPrice / nightCount : 0;

    return {
      basePrice: roomBasePrice * nightCount,
      adjustments,
      totalPrice,
      pricePerNight,
    };
  }

  /**
   * Find the applicable pricing rule for a specific date
   * Returns the highest priority rule that covers the date
   * 
   * @param date - Date to check
   * @param rules - Array of pricing rules (should be pre-sorted by priority DESC)
   * @returns The highest priority rule that applies, or null if none apply
   */
  private findApplicableRule(date: Date, rules: PricingRule[]): PricingRule | null {
    for (const rule of rules) {
      const ruleStartDate = new Date(rule.startDate);
      const ruleEndDate = new Date(rule.endDate);
      
      // Check if the date falls within the rule's date range
      // Rule applies if: date >= startDate AND date < endDate
      if (date >= ruleStartDate && date < ruleEndDate) {
        return rule;
      }
    }
    return null;
  }

  /**
   * Apply a pricing rule to calculate the adjustment amount
   * 
   * @param basePrice - Base price per night
   * @param rule - Pricing rule to apply
   * @param date - Date for which the adjustment is being calculated
   * @returns Price adjustment details
   */
  private applyPricingRule(
    basePrice: number,
    rule: PricingRule,
    date: Date
  ): PriceAdjustment {
    let appliedAmount: number;

    if (rule.adjustmentType === 'percentage') {
      // Percentage adjustment: calculate percentage of base price
      appliedAmount = (basePrice * rule.adjustmentValue) / 100;
    } else {
      // Fixed adjustment: use the adjustment value directly
      appliedAmount = rule.adjustmentValue;
    }

    return {
      date,
      ruleName: rule.description,
      adjustmentType: rule.adjustmentType,
      adjustmentValue: rule.adjustmentValue,
      appliedAmount,
    };
  }

  /**
   * Add a new pricing rule
   * @param rule - Pricing rule to add
   * @returns Created pricing rule
   */
  async addPricingRule(rule: Omit<PricingRule, 'ruleId'>): Promise<PricingRule> {
    // Validate pricing rule data
    this.validatePricingRule(rule);
    return pricingRuleRepository.addPricingRule(rule);
  }

  /**
   * Update an existing pricing rule
   * @param ruleId - Rule ID to update
   * @param updates - Partial pricing rule data
   * @returns Updated pricing rule
   */
  async updatePricingRule(
    ruleId: string,
    updates: Partial<Omit<PricingRule, 'ruleId'>>
  ): Promise<PricingRule> {
    // Validate updates if provided
    if (Object.keys(updates).length > 0) {
      this.validatePricingRuleUpdates(updates);
    }
    return pricingRuleRepository.updatePricingRule(ruleId, updates);
  }

  /**
   * Delete a pricing rule
   * @param ruleId - Rule ID to delete
   * @returns True if deleted successfully
   */
  async deletePricingRule(ruleId: string): Promise<boolean> {
    return pricingRuleRepository.deletePricingRule(ruleId);
  }

  /**
   * Validate pricing rule data
   * @param rule - Pricing rule to validate
   * @throws Error if validation fails
   */
  private validatePricingRule(rule: Omit<PricingRule, 'ruleId'>): void {
    if (!rule.roomType || rule.roomType.trim() === '') {
      throw new Error('Room type is required');
    }

    if (!rule.startDate || !rule.endDate) {
      throw new Error('Start date and end date are required');
    }

    const startDate = new Date(rule.startDate);
    const endDate = new Date(rule.endDate);

    if (endDate < startDate) {
      throw new Error('End date must be after or equal to start date');
    }

    if (!['percentage', 'fixed'].includes(rule.adjustmentType)) {
      throw new Error('Adjustment type must be either "percentage" or "fixed"');
    }

    if (rule.adjustmentValue === undefined || rule.adjustmentValue === null) {
      throw new Error('Adjustment value is required');
    }

    if (rule.priority === undefined || rule.priority === null) {
      throw new Error('Priority is required');
    }

    if (rule.priority < 0) {
      throw new Error('Priority must be non-negative');
    }
  }

  /**
   * Validate pricing rule updates
   * @param updates - Partial pricing rule data to validate
   * @throws Error if validation fails
   */
  private validatePricingRuleUpdates(updates: Partial<Omit<PricingRule, 'ruleId'>>): void {
    if (updates.roomType !== undefined && updates.roomType.trim() === '') {
      throw new Error('Room type cannot be empty');
    }

    if (updates.startDate && updates.endDate) {
      const startDate = new Date(updates.startDate);
      const endDate = new Date(updates.endDate);
      if (endDate < startDate) {
        throw new Error('End date must be after or equal to start date');
      }
    }

    if (updates.adjustmentType !== undefined && !['percentage', 'fixed'].includes(updates.adjustmentType)) {
      throw new Error('Adjustment type must be either "percentage" or "fixed"');
    }

    if (updates.priority !== undefined && updates.priority < 0) {
      throw new Error('Priority must be non-negative');
    }
  }
}

export default new PricingEngine();
