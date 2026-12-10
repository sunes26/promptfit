/**
 * Supabase 테이블 타입. `generate_typescript_types`(public 스키마) 결과에서
 * 헬퍼 제네릭을 뺀 축약본이다. 마이그레이션을 바꾸면 다시 생성해 맞춘다.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          id: string;
          is_staff: boolean;
          nickname: string;
          nickname_changed_at: string | null;
          notify_comment: boolean;
          notify_content: boolean;
          notify_news: boolean;
          role: string;
        };
        Insert: never;
        Update: {
          nickname?: string;
          notify_comment?: boolean;
          notify_content?: boolean;
          notify_news?: boolean;
        };
        Relationships: [];
      };
      board_posts: {
        Row: {
          author_id: string;
          body: string;
          category: string;
          comment_count: number;
          created_at: string;
          edited_at: string | null;
          id: number;
          likes_count: number;
          pinned: boolean;
          prompt_block: string | null;
          status: string;
          title: string;
          updated_at: string;
          views: number;
        };
        Insert: {
          author_id: string;
          body: string;
          category: string;
          prompt_block?: string | null;
          title: string;
        };
        Update: { body?: string; prompt_block?: string | null; status?: string; title?: string };
        Relationships: [
          {
            foreignKeyName: "board_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      board_comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: number;
          likes_count: number;
          parent_id: number | null;
          post_id: number;
          status: string;
        };
        Insert: { author_id: string; body: string; parent_id?: number | null; post_id: number };
        Update: { status?: string };
        Relationships: [
          {
            foreignKeyName: "board_comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "board_comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "board_posts";
            referencedColumns: ["id"];
          },
        ];
      };
      board_post_likes: {
        Row: { created_at: string; post_id: number; user_id: string };
        Insert: { post_id: number; user_id: string };
        Update: never;
        Relationships: [];
      };
      board_comment_likes: {
        Row: { comment_id: number; created_at: string; user_id: string };
        Insert: { comment_id: number; user_id: string };
        Update: never;
        Relationships: [];
      };
      board_scraps: {
        Row: { created_at: string; post_id: number; user_id: string };
        Insert: { post_id: number; user_id: string };
        Update: never;
        Relationships: [];
      };
      board_reports: {
        Row: {
          created_at: string;
          detail: string | null;
          id: number;
          reason: string;
          reporter_id: string;
          status: string;
          target_id: number;
          target_type: string;
        };
        Insert: {
          detail?: string | null;
          reason: string;
          reporter_id: string;
          target_id: number;
          target_type: string;
        };
        Update: { status?: string };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      board_category_counts: {
        Args: Record<PropertyKey, never>;
        Returns: { category: string; total: number }[];
      };
      increment_post_views: { Args: { p_post_id: number }; Returns: undefined };
      delete_own_post: { Args: { p_post_id: number }; Returns: undefined };
      delete_own_comment: { Args: { p_comment_id: number }; Returns: undefined };
      record_consent: {
        Args: { p_over14: boolean; p_terms: boolean; p_privacy: boolean; p_marketing: boolean };
        Returns: undefined;
      };
      my_consent_status: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_profile_settings: {
        Args: Record<PropertyKey, never>;
        Returns: {
          nickname: string;
          nickname_changed_at: string | null;
          notify_news: boolean;
          notify_content: boolean;
          notify_comment: boolean;
        }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
