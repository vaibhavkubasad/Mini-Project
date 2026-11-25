export interface PlanMaterialData {
  materialId: number;
  materialName: string;
  category: string;
  unit: string;
  requiredQuantity: number;
}

// In-memory store linking plan IDs to their assigned raw materials
export const planMaterialStore = new Map<number, PlanMaterialData>();
