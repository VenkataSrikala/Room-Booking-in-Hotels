import { PricingRuleRepository } from '../PricingRuleRepository';
import { query } from '../../db/pool';

// Mock the database pool
jest.mock('../../db/pool');

const mockedQuery = query as jest.MockedFunction<typeof query>;

describe('PricingRuleRepository', () => {
  let repository: PricingRuleRepository;

  beforeEach(() => {
    repository = new PricingRuleRepository();
    jest.clearAllMocks();
  });

  describe('addPricingRule', () => {
    it('should add a new pricing rule and return it with generated ID', async () => {
      const ruleInput = {
        roomType: 'Deluxe',
        startDate: new Date('2024-12-20'),
        endDate: new Date('2024-12-31'),
        adjustmentType: 'percentage' as const,
        adjustmentValue: 50,
        priority: 10,
        description: 'Holiday Season Premium',
      };

      const mockResult = {
        rows: [
          {
            ruleId: 'rule-123',
            roomType: 'Deluxe',
            startDate: new Date('2024-12-20'),
            endDate: new Date('2024-12-31'),
            adjustmentType: 'percentage',
            adjustmentValue: 50,
            priority: 10,
            description: 'Holiday Season Premium',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      };

      mockedQuery.mockResolvedValue(mockResult as any);

      const result = await repository.addPricingRule(ruleInput);

      expect(result).toEqual(mockResult.rows[0]);
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO pricing_rules'),
        [
          ruleInput.roomType,
          ruleInput.startDate,
          ruleInput.endDate,
          ruleInput.adjustmentType,
          ruleInput.adjustmentValue,
          ruleInput.priority,
          ruleInput.description,
        ]
      );
    });

    it('should handle fixed adjustment type', async () => {
      const ruleInput = {
        roomType: 'Standard',
        startDate: new Date('2024-06-01'),
        endDate: new Date('2024-06-30'),
        adjustmentType: 'fixed' as const,
        adjustmentValue: 500,
        priority: 5,
        description: 'Summer Discount',
      };

      const mockResult = {
        rows: [
          {
            ruleId: 'rule-456',
            ...ruleInput,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      };

      mockedQuery.mockResolvedValue(mockResult as any);

      const result = await repository.addPricingRule(ruleInput);

      expect(result.adjustmentType).toBe('fixed');
      expect(result.adjustmentValue).toBe(500);
    });
  });

  describe('updatePricingRule', () => {
    it('should update pricing rule fields', async () => {
      const ruleId = 'rule-123';
      const updates = {
        adjustmentValue: 75,
        priority: 15,
        description: 'Updated Holiday Premium',
      };

      const mockResult = {
        rows: [
          {
            ruleId,
            roomType: 'Deluxe',
            startDate: new Date('2024-12-20'),
            endDate: new Date('2024-12-31'),
            adjustmentType: 'percentage',
            adjustmentValue: 75,
            priority: 15,
            description: 'Updated Holiday Premium',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      };

      mockedQuery.mockResolvedValue(mockResult as any);

      const result = await repository.updatePricingRule(ruleId, updates);

      expect(result.adjustmentValue).toBe(75);
      expect(result.priority).toBe(15);
      expect(result.description).toBe('Updated Holiday Premium');
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE pricing_rules'),
        expect.arrayContaining([75, 15, 'Updated Holiday Premium', ruleId])
      );
    });

    it('should update only provided fields', async () => {
      const ruleId = 'rule-123';
      const updates = {
        priority: 20,
      };

      const mockResult = {
        rows: [
          {
            ruleId,
            roomType: 'Deluxe',
            startDate: new Date('2024-12-20'),
            endDate: new Date('2024-12-31'),
            adjustmentType: 'percentage',
            adjustmentValue: 50,
            priority: 20,
            description: 'Holiday Season Premium',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
      };

      mockedQuery.mockResolvedValue(mockResult as any);

      const result = await repository.updatePricingRule(ruleId, updates);

      expect(result.priority).toBe(20);
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('priority = $1'),
        expect.arrayContaining([20, ruleId])
      );
    });

    it('should throw error when no fields to update', async () => {
      const ruleId = 'rule-123';
      const updates = {};

      await expect(repository.updatePricingRule(ruleId, updates)).rejects.toThrow(
        'No fields to update'
      );
    });

    it('should throw error when rule not found', async () => {
      const ruleId = 'nonexistent';
      const updates = { priority: 10 };

      mockedQuery.mockResolvedValue({ rows: [] } as any);

      await expect(repository.updatePricingRule(ruleId, updates)).rejects.toThrow(
        `Pricing rule with ID ${ruleId} not found`
      );
    });
  });

  describe('deletePricingRule', () => {
    it('should delete a pricing rule and return true', async () => {
      const ruleId = 'rule-123';

      mockedQuery.mockResolvedValue({
        rows: [{ rule_id: ruleId }],
      } as any);

      const result = await repository.deletePricingRule(ruleId);

      expect(result).toBe(true);
      expect(mockedQuery).toHaveBeenCalledWith(
        'DELETE FROM pricing_rules WHERE rule_id = $1 RETURNING rule_id',
        [ruleId]
      );
    });

    it('should throw error when rule not found', async () => {
      const ruleId = 'nonexistent';

      mockedQuery.mockResolvedValue({ rows: [] } as any);

      await expect(repository.deletePricingRule(ruleId)).rejects.toThrow(
        `Pricing rule with ID ${ruleId} not found`
      );
    });
  });

  describe('getPricingRulesForDateRange', () => {
    it('should return rules for room type and date range ordered by priority', async () => {
      const roomType = 'Deluxe';
      const startDate = new Date('2024-12-15');
      const endDate = new Date('2024-12-25');

      const mockRules = [
        {
          ruleId: 'rule-1',
          roomType: 'Deluxe',
          startDate: new Date('2024-12-20'),
          endDate: new Date('2024-12-31'),
          adjustmentType: 'percentage',
          adjustmentValue: 50,
          priority: 10,
          description: 'High priority rule',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          ruleId: 'rule-2',
          roomType: 'Deluxe',
          startDate: new Date('2024-12-01'),
          endDate: new Date('2024-12-31'),
          adjustmentType: 'fixed',
          adjustmentValue: 1000,
          priority: 5,
          description: 'Lower priority rule',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockedQuery.mockResolvedValue({ rows: mockRules } as any);

      const result = await repository.getPricingRulesForDateRange(
        roomType,
        startDate,
        endDate
      );

      expect(result).toEqual(mockRules);
      expect(result[0].priority).toBeGreaterThan(result[1].priority);
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('ORDER BY priority DESC'),
        [roomType, startDate, endDate]
      );
    });

    it('should return empty array when no rules match', async () => {
      const roomType = 'Standard';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-10');

      mockedQuery.mockResolvedValue({ rows: [] } as any);

      const result = await repository.getPricingRulesForDateRange(
        roomType,
        startDate,
        endDate
      );

      expect(result).toEqual([]);
    });

    it('should use correct date overlap logic', async () => {
      const roomType = 'Deluxe';
      const startDate = new Date('2024-12-15');
      const endDate = new Date('2024-12-25');

      mockedQuery.mockResolvedValue({ rows: [] } as any);

      await repository.getPricingRulesForDateRange(roomType, startDate, endDate);

      // Verify the query uses correct overlap logic:
      // start_date < requestedEndDate AND end_date >= requestedStartDate
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('start_date < $3'),
        expect.arrayContaining([roomType, startDate, endDate])
      );
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('end_date >= $2'),
        expect.arrayContaining([roomType, startDate, endDate])
      );
    });
  });

  describe('getPricingRule', () => {
    it('should return a single pricing rule by ID', async () => {
      const ruleId = 'rule-123';
      const mockRule = {
        ruleId,
        roomType: 'Deluxe',
        startDate: new Date('2024-12-20'),
        endDate: new Date('2024-12-31'),
        adjustmentType: 'percentage',
        adjustmentValue: 50,
        priority: 10,
        description: 'Holiday Season Premium',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockedQuery.mockResolvedValue({ rows: [mockRule] } as any);

      const result = await repository.getPricingRule(ruleId);

      expect(result).toEqual(mockRule);
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE rule_id = $1'),
        [ruleId]
      );
    });

    it('should return null when rule not found', async () => {
      const ruleId = 'nonexistent';

      mockedQuery.mockResolvedValue({ rows: [] } as any);

      const result = await repository.getPricingRule(ruleId);

      expect(result).toBeNull();
    });
  });

  describe('listPricingRules', () => {
    it('should return all pricing rules when no filters provided', async () => {
      const mockRules = [
        {
          ruleId: 'rule-1',
          roomType: 'Deluxe',
          startDate: new Date('2024-12-20'),
          endDate: new Date('2024-12-31'),
          adjustmentType: 'percentage',
          adjustmentValue: 50,
          priority: 10,
          description: 'Holiday Season',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          ruleId: 'rule-2',
          roomType: 'Standard',
          startDate: new Date('2024-06-01'),
          endDate: new Date('2024-06-30'),
          adjustmentType: 'fixed',
          adjustmentValue: 500,
          priority: 5,
          description: 'Summer Discount',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockedQuery.mockResolvedValue({ rows: mockRules } as any);

      const result = await repository.listPricingRules();

      expect(result).toEqual(mockRules);
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.not.stringContaining('WHERE'),
        []
      );
    });

    it('should filter by room type when provided', async () => {
      const mockRules = [
        {
          ruleId: 'rule-1',
          roomType: 'Deluxe',
          startDate: new Date('2024-12-20'),
          endDate: new Date('2024-12-31'),
          adjustmentType: 'percentage',
          adjustmentValue: 50,
          priority: 10,
          description: 'Holiday Season',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockedQuery.mockResolvedValue({ rows: mockRules } as any);

      const result = await repository.listPricingRules({ roomType: 'Deluxe' });

      expect(result).toEqual(mockRules);
      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE room_type = $1'),
        ['Deluxe']
      );
    });

    it('should order results by priority descending and start date ascending', async () => {
      mockedQuery.mockResolvedValue({ rows: [] } as any);

      await repository.listPricingRules();

      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('ORDER BY priority DESC, start_date ASC'),
        []
      );
    });
  });

  describe('Edge cases', () => {
    it('should handle rules with same priority ordered by creation date', async () => {
      const roomType = 'Deluxe';
      const startDate = new Date('2024-12-15');
      const endDate = new Date('2024-12-25');

      const mockRules = [
        {
          ruleId: 'rule-1',
          roomType: 'Deluxe',
          startDate: new Date('2024-12-20'),
          endDate: new Date('2024-12-31'),
          adjustmentType: 'percentage',
          adjustmentValue: 50,
          priority: 10,
          description: 'Rule 1',
          createdAt: new Date('2024-01-02'),
          updatedAt: new Date(),
        },
        {
          ruleId: 'rule-2',
          roomType: 'Deluxe',
          startDate: new Date('2024-12-01'),
          endDate: new Date('2024-12-31'),
          adjustmentType: 'fixed',
          adjustmentValue: 1000,
          priority: 10,
          description: 'Rule 2',
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date(),
        },
      ];

      mockedQuery.mockResolvedValue({ rows: mockRules } as any);

      await repository.getPricingRulesForDateRange(roomType, startDate, endDate);

      expect(mockedQuery).toHaveBeenCalledWith(
        expect.stringContaining('ORDER BY priority DESC, created_at DESC'),
        [roomType, startDate, endDate]
      );
    });

    it('should handle date range that spans multiple rules', async () => {
      const roomType = 'Deluxe';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-12-31');

      const mockRules = [
        {
          ruleId: 'rule-1',
          roomType: 'Deluxe',
          startDate: new Date('2024-06-01'),
          endDate: new Date('2024-06-30'),
          adjustmentType: 'percentage',
          adjustmentValue: 20,
          priority: 5,
          description: 'Summer',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          ruleId: 'rule-2',
          roomType: 'Deluxe',
          startDate: new Date('2024-12-20'),
          endDate: new Date('2024-12-31'),
          adjustmentType: 'percentage',
          adjustmentValue: 50,
          priority: 10,
          description: 'Holiday',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockedQuery.mockResolvedValue({ rows: mockRules } as any);

      const result = await repository.getPricingRulesForDateRange(
        roomType,
        startDate,
        endDate
      );

      expect(result.length).toBe(2);
    });
  });
});
