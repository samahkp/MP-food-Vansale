import { createContext } from 'react'
import type { User } from '@supabase/supabase-js'
import type { UserProfile, UserRole } from '../types'

export interface AuthContextType {
  user: User | null
  profile: UserProfile | null
  role: UserRole | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  setDemoUser: (role: UserRole) => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

