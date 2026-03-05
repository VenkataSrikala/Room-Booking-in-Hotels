/**
 * Pricing rule data model interfaces
 * Represents dynamic pricing rules for room types based on date ranges
 */

export type AdjustmentType = 'percentage' | 'fixed';

export interface PricingRule {
  ruleId?: string;
  roomType: string;
  startDate: Date;
  endDate: Date;
  adjustmentType: AdjustmentType;
  adjustmentValue: number;
  priority: number;
  description: string;
}

export interface PriceBreakdown {
  basePrice: number;
  adjustments: PriceAdjustment[];
  totalPrice: number;
  pricePerNight: number;
}

export interface PriceAdjustment {
  date: Date;
  ruleName: string;
  adjustmentType: AdjustmentType;
  adjustmentValue: number;
  appliedAmount: number;
}
