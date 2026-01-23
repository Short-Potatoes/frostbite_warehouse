const ValidationModel = require('../models/validationModel');

class ValidationController {
  static async validateTemperature(req, res) {
    try {
      const { date } = req.body;
      
      if (!date) {
        return res.status(400).json({ error: 'Date is required' });
      }

      const demands = await ValidationModel.validateTemperature(date);
      
      const issues = [];
      
      for (const demand of demands) {
        const warehouses = await ValidationModel.getWarehousesOnRoute(demand.location_id);
        
        let canStore = false;
        let incompatibleWarehouses = [];
        
        for (const warehouse of warehouses) {
          const storageUnits = await ValidationModel.getStorageUnitsForWarehouse(warehouse.id);
          
          const compatible = storageUnits.some(unit => 
            unit.min_temperature <= demand.product_min_temp && 
            unit.max_temperature >= demand.product_max_temp
          );
          
          if (compatible) {
            canStore = true;
            break;
          } else {
            incompatibleWarehouses.push(warehouse.name);
          }
        }
        
        if (!canStore && warehouses.length > 0) {
          issues.push(
            `Product ${demand.product_name} is temperature incompatible with storage at location ${incompatibleWarehouses.join(', ')} for ${demand.location_name}`
          );
        }
      }

      if (issues.length > 0) {
        return res.json({ valid: false, issues });
      }

      res.json({ valid: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  static async validateNetwork(req, res) {
    try {
      const { date } = req.body;
      
      if (!date) {
        return res.status(400).json({ error: 'Date is required' });
      }

      const demands = await ValidationModel.getDemandsForDate(date);
      const routes = await ValidationModel.getRoutes();
      const storageUnits = await ValidationModel.getStorageUnits();

      const routeUsage = {};
      const storageUsage = {};
      const issues = new Set();
      const minCapacityViolations = [];

      for (const route of routes) {
        routeUsage[route.id] = 0;
      }

      for (const unit of storageUnits) {
        if (!storageUsage[unit.location_id]) {
          storageUsage[unit.location_id] = {};
        }
        storageUsage[unit.location_id][unit.id] = 0;
      }

      for (const demand of demands) {
        const applicableRoutes = routes.filter(r => r.to_id === demand.location_id);
        
        if (applicableRoutes.length === 0) continue;

        const demandAmount = demand.min_quantity;

        for (const route of applicableRoutes) {
          routeUsage[route.id] += demandAmount;

          const warehouseUnits = storageUnits.filter(u => u.location_id === route.from_id);
          for (const unit of warehouseUnits) {
            storageUsage[route.from_id][unit.id] += demandAmount;
          }
        }
      }

      for (const route of routes) {
        const usage = routeUsage[route.id];
        
        if (usage > route.capacity) {
          issues.add('MAX_CAPACITY_VIOLATION');
        }
        
        if (usage > 0 && usage < route.min_shipment) {
          issues.add('MIN_CAPACITY_VIOLATION');
          
          const fromLocation = await ValidationModel.getWarehousesOnRoute(route.to_id);
          const fromName = fromLocation.find(l => l.id === route.from_id)?.name || 'Unknown';
          
          minCapacityViolations.push({
            from: fromName,
            to: route.to_id,
            used_capacity: usage,
            minShipment: route.min_shipment
          });
        }
      }

      for (const locationId in storageUsage) {
        let totalCapacity = 0;
        let totalUsage = 0;

        for (const unitId in storageUsage[locationId]) {
          const unit = storageUnits.find(u => u.id === unitId);
          totalCapacity += unit.capacity;
          totalUsage += storageUsage[locationId][unitId];
        }

        if (totalUsage > totalCapacity) {
          issues.add('MAX_CAPACITY_VIOLATION');
        }
      }

      if (issues.size > 0) {
        const response = {
          feasible: false,
          issues: Array.from(issues)
        };

        if (minCapacityViolations.length > 0) {
          response.min_capacity_violations = minCapacityViolations;
        }

        return res.json(response);
      }

      res.json({ feasible: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = ValidationController;
