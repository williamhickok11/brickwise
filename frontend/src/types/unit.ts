export interface Unit {
  id: number
  property_id: number
  name: string
  bedrooms: number
  bathrooms: number
  size_sqft: number
  monthly_rent: number
  deposit: number
  lease_length_months: number
  created_at: string
  updated_at: string
}

export interface CreateUnitRequest {
  name: string
  bedrooms?: number
  bathrooms?: number
  size_sqft?: number
  monthly_rent?: number
  deposit?: number
  lease_length_months?: number
}
