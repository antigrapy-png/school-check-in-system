export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      absensi_harian: {
        Row: {
          catatan: string | null
          created_at: string | null
          device_info: Json | null
          id: string
          ip_address: string | null
          kelas_id: string
          latitude: number | null
          longitude: number | null
          qr_session_id: string | null
          siswa_id: string
          status: string
          tahun_ajaran_id: string
          tanggal: string
          updated_at: string | null
        }
        Insert: {
          catatan?: string | null
          created_at?: string | null
          device_info?: Json | null
          id?: string
          ip_address?: string | null
          kelas_id: string
          latitude?: number | null
          longitude?: number | null
          qr_session_id?: string | null
          siswa_id: string
          status: string
          tahun_ajaran_id: string
          tanggal?: string
          updated_at?: string | null
        }
        Update: {
          catatan?: string | null
          created_at?: string | null
          device_info?: Json | null
          id?: string
          ip_address?: string | null
          kelas_id?: string
          latitude?: number | null
          longitude?: number | null
          qr_session_id?: string | null
          siswa_id?: string
          status?: string
          tahun_ajaran_id?: string
          tanggal?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "absensi_harian_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absensi_harian_qr_session_id_fkey"
            columns: ["qr_session_id"]
            isOneToOne: false
            referencedRelation: "qr_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absensi_harian_siswa_id_fkey"
            columns: ["siswa_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absensi_harian_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      absensi_mapel: {
        Row: {
          created_at: string | null
          device_info: Json | null
          id: string
          ip_address: string | null
          jadwal_id: string
          latitude: number | null
          longitude: number | null
          qr_session_id: string | null
          siswa_id: string
          status: string
          tahun_ajaran_id: string
          tanggal: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          device_info?: Json | null
          id?: string
          ip_address?: string | null
          jadwal_id: string
          latitude?: number | null
          longitude?: number | null
          qr_session_id?: string | null
          siswa_id: string
          status: string
          tahun_ajaran_id: string
          tanggal?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          device_info?: Json | null
          id?: string
          ip_address?: string | null
          jadwal_id?: string
          latitude?: number | null
          longitude?: number | null
          qr_session_id?: string | null
          siswa_id?: string
          status?: string
          tahun_ajaran_id?: string
          tanggal?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "absensi_mapel_jadwal_id_fkey"
            columns: ["jadwal_id"]
            isOneToOne: false
            referencedRelation: "jadwal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absensi_mapel_qr_session_id_fkey"
            columns: ["qr_session_id"]
            isOneToOne: false
            referencedRelation: "qr_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absensi_mapel_siswa_id_fkey"
            columns: ["siswa_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "absensi_mapel_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      izin: {
        Row: {
          alasan: string
          approved_at: string | null
          approved_by: string | null
          catatan_approval: string | null
          created_at: string | null
          file_url: string | null
          id: string
          kelas_id: string
          siswa_id: string
          status: string
          tahun_ajaran_id: string
          tanggal_mulai: string
          tanggal_selesai: string
          tipe: string
          updated_at: string | null
        }
        Insert: {
          alasan: string
          approved_at?: string | null
          approved_by?: string | null
          catatan_approval?: string | null
          created_at?: string | null
          file_url?: string | null
          id?: string
          kelas_id: string
          siswa_id: string
          status?: string
          tahun_ajaran_id: string
          tanggal_mulai: string
          tanggal_selesai: string
          tipe: string
          updated_at?: string | null
        }
        Update: {
          alasan?: string
          approved_at?: string | null
          approved_by?: string | null
          catatan_approval?: string | null
          created_at?: string | null
          file_url?: string | null
          id?: string
          kelas_id?: string
          siswa_id?: string
          status?: string
          tahun_ajaran_id?: string
          tanggal_mulai?: string
          tanggal_selesai?: string
          tipe?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "izin_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "izin_siswa_id_fkey"
            columns: ["siswa_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "izin_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      jadwal: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          guru_id: string
          hari: number
          id: string
          jam_ke: number
          jam_mulai: string
          jam_selesai: string
          kelas_id: string
          mapel_id: string
          minggu_tipe: string | null
          semester_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          guru_id: string
          hari: number
          id?: string
          jam_ke: number
          jam_mulai: string
          jam_selesai: string
          kelas_id: string
          mapel_id: string
          minggu_tipe?: string | null
          semester_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          guru_id?: string
          hari?: number
          id?: string
          jam_ke?: number
          jam_mulai?: string
          jam_selesai?: string
          kelas_id?: string
          mapel_id?: string
          minggu_tipe?: string | null
          semester_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jadwal_guru_id_fkey"
            columns: ["guru_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jadwal_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jadwal_mapel_id_fkey"
            columns: ["mapel_id"]
            isOneToOne: false
            referencedRelation: "mapel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jadwal_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semester"
            referencedColumns: ["id"]
          },
        ]
      }
      jurusan: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          deskripsi: string | null
          id: string
          kode: string
          nama: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          deskripsi?: string | null
          id?: string
          kode: string
          nama: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          deskripsi?: string | null
          id?: string
          kode?: string
          nama?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      kalender_akademik: {
        Row: {
          created_at: string | null
          deskripsi: string | null
          id: string
          judul: string
          tahun_ajaran_id: string | null
          tanggal_mulai: string
          tanggal_selesai: string
          tipe: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deskripsi?: string | null
          id?: string
          judul: string
          tahun_ajaran_id?: string | null
          tanggal_mulai: string
          tanggal_selesai: string
          tipe?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deskripsi?: string | null
          id?: string
          judul?: string
          tahun_ajaran_id?: string | null
          tanggal_mulai?: string
          tanggal_selesai?: string
          tipe?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kalender_akademik_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      kelas: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          id: string
          jurusan_id: string
          ketua_kelas_id: string | null
          nama: string
          nomor_kelas: number
          tahun_ajaran_id: string
          tingkat: number
          updated_at: string | null
          wali_kelas_id: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          jurusan_id: string
          ketua_kelas_id?: string | null
          nama: string
          nomor_kelas?: number
          tahun_ajaran_id: string
          tingkat: number
          updated_at?: string | null
          wali_kelas_id?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          jurusan_id?: string
          ketua_kelas_id?: string | null
          nama?: string
          nomor_kelas?: number
          tahun_ajaran_id?: string
          tingkat?: number
          updated_at?: string | null
          wali_kelas_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kelas_jurusan_id_fkey"
            columns: ["jurusan_id"]
            isOneToOne: false
            referencedRelation: "jurusan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kelas_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      mapel: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          id: string
          is_piket: boolean | null
          jam_per_minggu: number | null
          jurusan_id: string | null
          kode: string
          nama: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_piket?: boolean | null
          jam_per_minggu?: number | null
          jurusan_id?: string | null
          kode: string
          nama: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_piket?: boolean | null
          jam_per_minggu?: number | null
          jurusan_id?: string | null
          kode?: string
          nama?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mapel_jurusan_id_fkey"
            columns: ["jurusan_id"]
            isOneToOne: false
            referencedRelation: "jurusan"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          is_read: boolean | null
          message: string
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      permissions: {
        Row: {
          id: string
          permission: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Insert: {
          id?: string
          permission: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          id?: string
          permission?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          deleted_at: string | null
          device_fingerprint: string | null
          full_name: string
          id: string
          is_ketua_kelas: boolean | null
          is_wali_kelas: boolean | null
          jurusan_id: string | null
          kelas_id: string | null
          nip: string | null
          nis: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          deleted_at?: string | null
          device_fingerprint?: string | null
          full_name: string
          id: string
          is_ketua_kelas?: boolean | null
          is_wali_kelas?: boolean | null
          jurusan_id?: string | null
          kelas_id?: string | null
          nip?: string | null
          nis?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          deleted_at?: string | null
          device_fingerprint?: string | null
          full_name?: string
          id?: string
          is_ketua_kelas?: boolean | null
          is_wali_kelas?: boolean | null
          jurusan_id?: string | null
          kelas_id?: string | null
          nip?: string | null
          nis?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_jurusan_id_fkey"
            columns: ["jurusan_id"]
            isOneToOne: false
            referencedRelation: "jurusan"
            referencedColumns: ["id"]
          },
        ]
      }
      qr_sessions: {
        Row: {
          created_at: string | null
          expired_at: string
          guru_id: string
          id: string
          is_active: boolean | null
          jadwal_id: string | null
          kelas_id: string
          mapel_id: string | null
          tahun_ajaran_id: string
          tanggal: string
          tipe: string
          token: string
        }
        Insert: {
          created_at?: string | null
          expired_at: string
          guru_id: string
          id?: string
          is_active?: boolean | null
          jadwal_id?: string | null
          kelas_id: string
          mapel_id?: string | null
          tahun_ajaran_id: string
          tanggal?: string
          tipe: string
          token: string
        }
        Update: {
          created_at?: string | null
          expired_at?: string
          guru_id?: string
          id?: string
          is_active?: boolean | null
          jadwal_id?: string | null
          kelas_id?: string
          mapel_id?: string | null
          tahun_ajaran_id?: string
          tanggal?: string
          tipe?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "qr_sessions_guru_id_fkey"
            columns: ["guru_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qr_sessions_jadwal_id_fkey"
            columns: ["jadwal_id"]
            isOneToOne: false
            referencedRelation: "jadwal"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qr_sessions_kelas_id_fkey"
            columns: ["kelas_id"]
            isOneToOne: false
            referencedRelation: "kelas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qr_sessions_mapel_id_fkey"
            columns: ["mapel_id"]
            isOneToOne: false
            referencedRelation: "mapel"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qr_sessions_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      semester: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          id: string
          is_active: boolean | null
          tahun_ajaran_id: string
          tanggal_mulai: string
          tanggal_selesai: string
          tipe: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_active?: boolean | null
          tahun_ajaran_id: string
          tanggal_mulai: string
          tanggal_selesai: string
          tipe: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_active?: boolean | null
          tahun_ajaran_id?: string
          tanggal_mulai?: string
          tanggal_selesai?: string
          tipe?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "semester_tahun_ajaran_id_fkey"
            columns: ["tahun_ajaran_id"]
            isOneToOne: false
            referencedRelation: "tahun_ajaran"
            referencedColumns: ["id"]
          },
        ]
      }
      tahun_ajaran: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          id: string
          is_active: boolean | null
          nama: string
          tanggal_mulai: string
          tanggal_selesai: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_active?: boolean | null
          nama: string
          tanggal_mulai: string
          tanggal_selesai: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          id?: string
          is_active?: boolean | null
          nama?: string
          tanggal_mulai?: string
          tanggal_selesai?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "guru" | "siswa"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "guru", "siswa"],
    },
  },
} as const
