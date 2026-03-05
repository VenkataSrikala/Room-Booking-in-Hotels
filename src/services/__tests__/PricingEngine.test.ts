import { PricingEngine } from '../PricingEngine';
import pricingRuleRepository from '../../repositories/PricingRuleRepository';
import roomRepository from '../../repositories/RoomRepository';
import { PricingRule } from '../../models/PricingRule';
import { Room } from '../../models/Room';

// Mock the repositories
jest.mock('../../repositories/PricingRuleRepository');
jest.mock('../../repositories/RoomRepository');

describe('PricingEngine', () => {
  let pricingEngine: PricingEngine;
  const mockPricingRuleRepository = pricingRuleRepository as jest.Mocked<typeof pricingRuleRepository>;
  const mockRoomRepository = roomRepository as jest.Mocked<typeof roomRepository>;

  beforeEach(() => {
    pricingEngine = new PricingEngine();
    jest.clearAllMocks();
  });

  describe('calculatePrice', () => {
    const basePrice = 1000;
    const roomType = 'Deluxe';
    const checkInDate = new Date('2024-01-10');
    const checkOutDate = new Date('2024-01-15'); // 5 nights

    it('should calculate price with base price only when no rules apply', async () => {
      mockRoomRepository.listRooms.mockResolvedValue([
        { roomId: '1', roomType, basePrice } as Room,
      ]);
      mockPricingRuleRepository.getPricingRulesForDateRange.mockResolvedValue([]);

      const result = await pricingEngine.calculatePrice(roomType, checkInDate, checkOutDate);

      expect(result.basePrice).toBe(5000); // 1000 * 5 nights
      expect(result.totalPrice).toBe(5000);
      expect(result.pricePerNight).toBe(1000);
      expect(result.adjustments).toHaveLength(0);
    });

    it('should apply percentage adjustment correctly', async () => {
      const rule: PricingRule = {
        ruleId: 'rule1',
        roomType,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-20'),
        adjustmentType: 'percentage',
        adjustmentValue: 20, // 20% increase
        priority: 1,
        description: 'Peak season',
      };

      mockRoomRepository.listRooms.mockResolvedValue([
        { roomId: '1', roomType, basePrice } as Room,
      ]);
      mockPricingRuleRepository.getPricingRulesForDateRange.mockResolvedValue([rule]);

      const result = await pricingEngine.calculatePrice(roomType, checkInDate, checkOutDate);

      // Each night: 1000 + (1000 * 20 / 100) = 1200
      // Total: 1200 * 5 = 6000
      expect(result.basePrice).toBe(5000);
      expect(result.totalPrice).toBe(6000);
      expect(result.pricePerNight).toBe(1200);
      expect(result.adjustments).toHaveLength(5); // One adjustment per night
      expect(result.adjustments[0].appliedAmount).toBe(200);
    });

    it('should apply fixed adjustment correctly', async () => {
      const rule: PricingRule = {
        ruleId: 'rule1',
        roomType,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-20'),
        adjustmentType: 'fixed',
        adjustmentValue: 300, // Fixed 300 increase
        priority: 1,
        description: 'Holiday surcharge',
      };

      mockRoomRepository.listRooms.mockResolvedValue([
        { roomId: '1', roomType, basePrice } as Room,
      ]);
      mockPricingRuleRepository.getPricingRulesForDateRange.mockResolvedValue([rule]);

      const result = await pricingEngine.calculatePrice(roomType, checkInDate, checkOutDate);

      // Each night: 1000 + 300 = 1300
      // Total: 1300 * 5 = 6500
      expect(result.basePrice).toBe(5000);
      expect(result.totalPrice).toBe(6500);
      expect(result.pricePerNight).toBe(1300);
      expect(result.adjustments).toHaveLength(5);
      expect(result.adjustments[0].appliedAmount).toBe(300);
    });

    it('should apply highest priority rule when multiple rules match', async () => {
      const lowPriorityRule: PricingRule = {
        ruleId: 'rule1',
        roomType,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-20'),
        adjustmentType: 'percentage',
        adjustmentValue: 10,
        priority: 1,
        description: 'Low priority',
      };

      const highPriorityRule: PricingRule = {
        ruleId: 'rule2',
        roomType,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-20'),
        adjustmentType: 'percentage',
        adjustmentValue: 30,
        priority: 5,
        description: 'High priority',
      };

      mockRoomRepository.listRooms.mockResolvedValue([
        { roomId: '1', roomType, basePrice } as Room,
      ]);
      // Repository returns rules sorted by priority DESC
      mockPricingRuleRepository.getPricingRulesForDateRange.mockResolvedValue([
        highPriorityRule,
        lowPriorityRule,
      ]);

      const result = await pricingEngine.calculatePrice(roomType, checkInDate, checkOutDate);

      // Should apply the high priority rule (30%)
      // Each night: 1000 + (1000 * 30 / 100) = 1300
      expect(result.totalPrice).toBe(6500);
      expect(result.adjustments[0].adjustmentValue).toBe(30);
      expect(result.adjustments[0].ruleName).toBe('High priority');
    });

    it('should handle partial date range coverage', async () => {
      const rule: PricingRule = {
        ruleId: 'rule1',
        roomType,
        startDate: new Date('2024-01-12'), // Starts on 3rd night
        endDate: new Date('2024-01-14'), // Ends on 4th night
        adjustmentType: 'fixed',
        adjustmentValue: 500,
        priority: 1,
        description: 'Weekend rate',
      };

      mockRoomRepository.listRooms.mockResolvedValue([
        { roomId: '1', roomType, basePrice } as Room,
      ]);
      mockPricingRuleRepository.getPricingRulesForDateRange.mockResolvedValue([rule]);

      const result = await pricingEngine.calculatePrice(roomType, checkInDate, checkOutDate);

      // Nights: Jan 10, 11 (no rule), Jan 12, 13 (with rule), Jan 14 (no rule)
      // Total: 1000 + 1000 + 1500 + 1500 + 1000 = 6000
      expect(result.basePrice).toBe(5000);
      expect(result.totalPrice).toBe(6000);
      expect(result.adjustments.length).toBe(2); // Only 2 nights have adjustments
    });

    it('should use provided base price when given', async () => {
      const customBasePrice = 1500;
      mockPricingRuleRepository.getPricingRulesForDateRange.mockResolvedValue([]);

      const result = await pricingEngine.calculatePrice(
        roomType,
        checkInDate,
        checkOutDate,
        customBasePrice
      );

      expect(result.basePrice).toBe(7500); // 1500 * 5 nights
      expect(result.totalPrice).toBe(7500);
      expect(mockRoomRepository.listRooms).not.toHaveBeenCalled();
    });

    it('should throw error when check-out date is before check-in date', async () => {
      const invalidCheckOut = new Date('2024-01-05');

      await expect(
        pricingEngine.calculatePrice(roomType, checkInDate, invalidCheckOut)
      ).rejects.toThrow('Check-out date must be after check-in date');
    });

    it('should throw error when check-out date equals check-in date', async () => {
      await expect(
        pricingEngine.calculatePrice(roomType, checkInDate, checkInDate)
      ).rejects.toThrow('Check-out date must be after check-in date');
    });

    it('should throw error when no rooms found for room type', async () => {
      mockRoomRepository.listRooms.mockResolvedValue([]);

      await expect(
        pricingEngine.calculatePrice(roomType, checkInDate, checkOutDate)
      ).rejects.toThrow(`No rooms found for room type: ${roomType}`);
    });
  });

  describe('addPricingRule', () => {
    it('should add a valid pricing rule', async () => {
      const rule: Omit<PricingRule, 'ruleId'> = {
        roomType: 'Deluxe',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        adjustmentType: 'percentage',
        adjustmentValue: 20,
        priority: 1,
        description: 'January special',
      };

      const createdRule: PricingRule = { ...rule, ruleId: 'rule1' };
      mockPricingRuleRepository.addPricingRule.mockResolvedValue(createdRule);

      const result = await pricingEngine.addPricingRule(rule);

      expect(result).toEqual(createdRule);
      expect(mockPricingRuleRepository.addPricingRule).toHaveBeenCalledWith(rule);
    });

    it('should throw error when room type is empty', async () => {
      const rule: Omit<PricingRule, 'ruleId'> = {
        roomType: '',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        adjustmentType: 'percentage',
        adjustmentValue: 20,
        priority: 1,
        description: 'Test',
      };

      await expect(pricingEngine.addPricingRule(rule)).rejects.toThrow('Room type is required');
    });

    it('should throw error when end date is before start date', async () => {
      const rule: Omit<PricingRule, 'ruleId'> = {
        roomType: 'Deluxe',
        startDate: new Date('2024-01-31'),
        endDate: new Date('2024-01-01'),
        adjustmentType: 'percentage',
        adjustmentValue: 20,
        priority: 1,
        description: 'Test',
      };

      await expect(pricingEngine.addPricingRule(rule)).rejects.toThrow(
        'End date must be after or equal to start date'
      );
    });

    it('should throw error when adjustment type is invalid', async () => {
      const rule: any = {
        roomType: 'Deluxe',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        adjustmentType: 'invalid',
        adjustmentValue: 20,
        priority: 1,
        description: 'Test',
      };

      await expect(pricingEngine.addPricingRule(rule)).rejects.toThrow(
        'Adjustment type must be either "percentage" or "fixed"'
      );
    });

    it('should throw error when priority is negative', async () => {
      const rule: Omit<PricingRule, 'ruleId'> = {
        roomType: 'Deluxe',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        adjustmentType: 'percentage',
        adjustmentValue: 20,
        priority: -1,
        description: 'Test',
      };

      await expect(pricingEngine.addPricingRule(rule)).rejects.toThrow(
        'Priority must be non-negative'
      );
    });
  });

  describe('updatePricingRule', () => {
    it('should update a pricing rule', async () => {
      const updates = { adjustmentValue: 25, description: 'Updated' };
      const updatedRule: PricingRule = {
        ruleId: 'rule1',
        roomType: 'Deluxe',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        adjustmentType: 'percentage',
        adjustmentValue: 25,
        priority: 1,
        description: 'Updated',
      };

      mockPricingRuleRepository.updatePricingRule.mockResolvedValue(updatedRule);

      const result = await pricingEngine.updatePricingRule('rule1', updates);

      expect(result).toEqual(updatedRule);
      expect(mockPricingRuleRepository.updatePricingRule).toHaveBeenCalledWith('rule1', updates);
    });

    it('should throw error when updating with invalid priority', async () => {
      const updates = { priority: -5 };

      await expect(pricingEngine.updatePricingRule('rule1', updates)).rejects.toThrow(
        'Priority must be non-negative'
      );
    });
  });

  describe('deletePricingRule', () => {
    it('should delete a pricing rule', async () => {
      mockPricingRuleRepository.deletePricingRule.mockResolvedValue(true);

      const result = await pricingEngine.deletePricingRule('rule1');

      expect(result).toBe(true);
      expect(mockPricingRuleRepository.deletePricingRule).toHaveBeenCalledWith('rule1');
    });
  });
});
