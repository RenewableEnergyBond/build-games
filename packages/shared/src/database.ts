/**
 * Supabase database types for the Rebond application.
 *
 * These types are manually maintained to match the Supabase schema.
 * In production, they would be generated with `supabase gen types typescript`.
 *
 * @see supabase/migrations/20260302000000_user_roles.sql
 */

export interface Database {
  public: {
    Tables: {
      user_roles: {
        Row: {
          id: string;
          address: string;
          role: string;
          project_id: string | null;
          granted_at: string;
          synced_at: string;
        };
        Insert: {
          id?: string;
          address: string;
          role: string;
          project_id?: string | null;
          granted_at?: string;
          synced_at?: string;
        };
        Update: {
          id?: string;
          address?: string;
          role?: string;
          project_id?: string | null;
          granted_at?: string;
          synced_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
