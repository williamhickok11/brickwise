export interface Residence {
  id: number
  property_id: number
  unit_id: number | null
  name: string
  phone: string
  email: string
  start_date: string
  end_date: string | null
  is_active: boolean
  is_minor: boolean
  monthly_rent: number
  created_at: string
  updated_at: string
}

export interface CreateResidenceRequest {
  property_id: number
  unit_id?: number | null
  name: string
  phone: string
  email: string
  start_date: string
  end_date?: string | null
  is_active: boolean
  is_minor?: boolean
  monthly_rent?: number
}

export interface UpdateResidenceRequest {
  property_id: number
  unit_id?: number | null
  name: string
  phone: string
  email: string
  start_date: string
  end_date?: string | null
  is_active: boolean
  is_minor?: boolean
  monthly_rent?: number
}

export interface ResidenceFilter {
  property_id?: number
  is_active?: boolean
}

