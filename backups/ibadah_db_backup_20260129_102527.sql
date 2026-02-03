--
-- PostgreSQL database dump
--

\restrict UAhEmRcHVZAxv4elWC1ccqMhfGk3xVhJVYIBi699s9zpyDCY4WHoBwNzW6gdb5b

-- Dumped from database version 16.11 (Ubuntu 16.11-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.11 (Ubuntu 16.11-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: GroupAssignmentMode; Type: TYPE; Schema: public; Owner: ibadah_user
--

CREATE TYPE public."GroupAssignmentMode" AS ENUM (
    'AUTO',
    'MANUAL'
);


ALTER TYPE public."GroupAssignmentMode" OWNER TO ibadah_user;

--
-- Name: GroupMemberStatus; Type: TYPE; Schema: public; Owner: ibadah_user
--

CREATE TYPE public."GroupMemberStatus" AS ENUM (
    'INVITED',
    'REQUESTED',
    'JOINED',
    'REJECTED',
    'LEFT'
);


ALTER TYPE public."GroupMemberStatus" OWNER TO ibadah_user;

--
-- Name: GroupRole; Type: TYPE; Schema: public; Owner: ibadah_user
--

CREATE TYPE public."GroupRole" AS ENUM (
    'ADMIN',
    'MEMBER'
);


ALTER TYPE public."GroupRole" OWNER TO ibadah_user;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: amol_categories; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.amol_categories (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    image_url text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.amol_categories OWNER TO ibadah_user;

--
-- Name: amol_duas; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.amol_duas (
    id text NOT NULL,
    amol_id text NOT NULL,
    order_index integer DEFAULT 0 NOT NULL,
    label text,
    arabic_text text NOT NULL,
    translation text,
    reference text,
    quran_ayah_id text,
    surah_number integer,
    ayah_number integer,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.amol_duas OWNER TO ibadah_user;

--
-- Name: amol_groups; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.amol_groups (
    id text NOT NULL,
    amol_id text NOT NULL,
    name text NOT NULL,
    description text,
    created_by text NOT NULL,
    target_count integer NOT NULL,
    current_progress integer DEFAULT 0 NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp(3) without time zone,
    max_members integer DEFAULT 10 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_private boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.amol_groups OWNER TO ibadah_user;

--
-- Name: amol_juz_selections; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.amol_juz_selections (
    id text NOT NULL,
    amol_id text NOT NULL,
    juz_number integer NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.amol_juz_selections OWNER TO ibadah_user;

--
-- Name: amol_quran_selections; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.amol_quran_selections (
    id text NOT NULL,
    amol_id text NOT NULL,
    selection_type text NOT NULL,
    juz_number integer,
    surah_number integer,
    start_ayah_number integer,
    end_ayah_number integer,
    ayah_ids text,
    metadata text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.amol_quran_selections OWNER TO ibadah_user;

--
-- Name: amol_sub_categories; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.amol_sub_categories (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    image_url text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    category_id text NOT NULL
);


ALTER TABLE public.amol_sub_categories OWNER TO ibadah_user;

--
-- Name: amols; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.amols (
    id text NOT NULL,
    category_id text NOT NULL,
    title text NOT NULL,
    description text,
    image_url text,
    target_count integer NOT NULL,
    target_unit text DEFAULT 'count'::text NOT NULL,
    reward_points integer NOT NULL,
    amol_type text DEFAULT 'one_time'::text NOT NULL,
    completion_type text DEFAULT 'incremental'::text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    can_group boolean DEFAULT false NOT NULL,
    created_by text NOT NULL,
    amol_data text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    sub_category_id text
);


ALTER TABLE public.amols OWNER TO ibadah_user;

--
-- Name: comment_likes; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.comment_likes (
    id text NOT NULL,
    comment_id text NOT NULL,
    user_id text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.comment_likes OWNER TO ibadah_user;

--
-- Name: community_posts; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.community_posts (
    id text NOT NULL,
    user_id text NOT NULL,
    title text,
    content text NOT NULL,
    post_type text DEFAULT 'TEXT'::text NOT NULL,
    media_urls text,
    tags text,
    is_public boolean DEFAULT true NOT NULL,
    likes_count integer DEFAULT 0 NOT NULL,
    comments_count integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.community_posts OWNER TO ibadah_user;

--
-- Name: conversations; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.conversations (
    id text NOT NULL,
    user_id text NOT NULL,
    title text NOT NULL,
    category text DEFAULT 'GENERAL'::text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    message_count integer DEFAULT 0 NOT NULL,
    last_message_at timestamp(3) without time zone,
    metadata text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.conversations OWNER TO ibadah_user;

--
-- Name: daily_prayer_completions; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.daily_prayer_completions (
    id text NOT NULL,
    user_amol_id text NOT NULL,
    prayer_type text NOT NULL,
    completion_date timestamp(3) without time zone NOT NULL,
    prayer_start_time timestamp(3) without time zone NOT NULL,
    prayer_end_time timestamp(3) without time zone NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.daily_prayer_completions OWNER TO ibadah_user;

--
-- Name: dhikr_logs; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.dhikr_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    dhikr_id text NOT NULL,
    count integer NOT NULL,
    date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.dhikr_logs OWNER TO ibadah_user;

--
-- Name: dhikrs; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.dhikrs (
    id text NOT NULL,
    amol_id text NOT NULL,
    title text NOT NULL,
    description text,
    target_count integer DEFAULT 100 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.dhikrs OWNER TO ibadah_user;

--
-- Name: duas; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.duas (
    id text NOT NULL,
    title text NOT NULL,
    arabic_text text NOT NULL,
    transliteration text NOT NULL,
    translation text NOT NULL,
    category text,
    source text,
    audio_url text,
    read_count integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.duas OWNER TO ibadah_user;

--
-- Name: feedback; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.feedback (
    id text NOT NULL,
    user_id text NOT NULL,
    message_id text NOT NULL,
    conversation_id text NOT NULL,
    rating integer,
    feedback_type text NOT NULL,
    comment text,
    categories text,
    is_resolved boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.feedback OWNER TO ibadah_user;

--
-- Name: group_invitations; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.group_invitations (
    id text NOT NULL,
    group_id text NOT NULL,
    inviter_id text NOT NULL,
    invitee_id text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    invited_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    responded_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.group_invitations OWNER TO ibadah_user;

--
-- Name: group_members; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.group_members (
    id text NOT NULL,
    group_id text NOT NULL,
    user_id text NOT NULL,
    contribution integer DEFAULT 0 NOT NULL,
    points_earned integer DEFAULT 0 NOT NULL,
    joined_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.group_members OWNER TO ibadah_user;

--
-- Name: messages; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.messages (
    id text NOT NULL,
    conversation_id text NOT NULL,
    user_id text NOT NULL,
    content text NOT NULL,
    message_type text DEFAULT 'TEXT'::text NOT NULL,
    is_from_user boolean NOT NULL,
    ai_model text,
    sources text,
    metadata text,
    is_edited boolean DEFAULT false NOT NULL,
    edit_history text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.messages OWNER TO ibadah_user;

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.notifications (
    id text NOT NULL,
    user_id text NOT NULL,
    title text NOT NULL,
    message text NOT NULL,
    notification_type text NOT NULL,
    data text,
    is_read boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.notifications OWNER TO ibadah_user;

--
-- Name: otp_verifications; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.otp_verifications (
    id text NOT NULL,
    user_id text NOT NULL,
    otp_code text NOT NULL,
    otp_type text NOT NULL,
    expires_at timestamp(3) without time zone NOT NULL,
    is_used boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.otp_verifications OWNER TO ibadah_user;

--
-- Name: payment_transactions; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.payment_transactions (
    id text NOT NULL,
    user_id text NOT NULL,
    subscription_id text,
    amount double precision NOT NULL,
    currency text DEFAULT 'USD'::text NOT NULL,
    payment_method text NOT NULL,
    transaction_id text NOT NULL,
    status text NOT NULL,
    metadata text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.payment_transactions OWNER TO ibadah_user;

--
-- Name: post_comments; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.post_comments (
    id text NOT NULL,
    post_id text NOT NULL,
    user_id text NOT NULL,
    parent_comment_id text,
    content text NOT NULL,
    likes_count integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.post_comments OWNER TO ibadah_user;

--
-- Name: post_likes; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.post_likes (
    id text NOT NULL,
    post_id text NOT NULL,
    user_id text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.post_likes OWNER TO ibadah_user;

--
-- Name: prayer_logs; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.prayer_logs (
    id text NOT NULL,
    user_id text NOT NULL,
    prayer_name text NOT NULL,
    prayer_date timestamp(3) without time zone NOT NULL,
    prayer_time timestamp(3) without time zone NOT NULL,
    notes text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.prayer_logs OWNER TO ibadah_user;

--
-- Name: prayer_times; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.prayer_times (
    id text NOT NULL,
    user_id text NOT NULL,
    date timestamp(3) without time zone NOT NULL,
    fajr_time timestamp(3) without time zone NOT NULL,
    sunrise_time timestamp(3) without time zone NOT NULL,
    dhuhr_time timestamp(3) without time zone NOT NULL,
    asr_time timestamp(3) without time zone NOT NULL,
    maghrib_time timestamp(3) without time zone NOT NULL,
    isha_time timestamp(3) without time zone NOT NULL,
    calculation_method text DEFAULT 'MWL'::text NOT NULL,
    latitude double precision,
    longitude double precision,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.prayer_times OWNER TO ibadah_user;

--
-- Name: push_notification_tokens; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.push_notification_tokens (
    id text NOT NULL,
    user_id text NOT NULL,
    device_token text NOT NULL,
    device_type text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.push_notification_tokens OWNER TO ibadah_user;

--
-- Name: qibla_locations; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.qibla_locations (
    id text NOT NULL,
    user_id text NOT NULL,
    location_name text,
    latitude double precision NOT NULL,
    longitude double precision NOT NULL,
    qibla_direction double precision NOT NULL,
    is_favorite boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.qibla_locations OWNER TO ibadah_user;

--
-- Name: quran_ayahs; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.quran_ayahs (
    id text NOT NULL,
    global_number integer,
    surah_number integer NOT NULL,
    ayah_number integer NOT NULL,
    arabic_text text NOT NULL,
    audio_url text,
    translations text,
    juz_number integer,
    manzil integer,
    page_number integer,
    ruku integer,
    is_sajda boolean DEFAULT false NOT NULL,
    hizb_quarter integer,
    point integer,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.quran_ayahs OWNER TO ibadah_user;

--
-- Name: quran_group_assignments; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.quran_group_assignments (
    id text NOT NULL,
    member_id text NOT NULL,
    juz_number integer NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_ayahs integer DEFAULT 0 NOT NULL,
    last_read_ayah integer,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.quran_group_assignments OWNER TO ibadah_user;

--
-- Name: quran_group_members; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.quran_group_members (
    id text NOT NULL,
    group_id text NOT NULL,
    user_id text NOT NULL,
    role public."GroupRole" DEFAULT 'MEMBER'::public."GroupRole" NOT NULL,
    status public."GroupMemberStatus" DEFAULT 'JOINED'::public."GroupMemberStatus" NOT NULL,
    invited_by text,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp(3) without time zone,
    joined_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.quran_group_members OWNER TO ibadah_user;

--
-- Name: quran_groups; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.quran_groups (
    id text NOT NULL,
    name text NOT NULL,
    description text,
    created_by text NOT NULL,
    max_members integer DEFAULT 30 NOT NULL,
    current_members integer DEFAULT 0 NOT NULL,
    assignment_mode public."GroupAssignmentMode" DEFAULT 'AUTO'::public."GroupAssignmentMode" NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_private boolean DEFAULT false NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp(3) without time zone,
    goal_completion_date timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.quran_groups OWNER TO ibadah_user;

--
-- Name: quran_juz; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.quran_juz (
    id text NOT NULL,
    number integer NOT NULL,
    name text,
    surah_count integer,
    start_surah_number integer NOT NULL,
    start_ayah_number integer NOT NULL,
    end_surah_number integer NOT NULL,
    end_ayah_number integer NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.quran_juz OWNER TO ibadah_user;

--
-- Name: quran_surahs; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.quran_surahs (
    id text NOT NULL,
    number integer NOT NULL,
    name_arabic text NOT NULL,
    name_english text,
    english_name_translation text,
    revelation_type text,
    ayah_count integer NOT NULL,
    total_points integer,
    hadith text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.quran_surahs OWNER TO ibadah_user;

--
-- Name: reminder_preferences; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.reminder_preferences (
    id text NOT NULL,
    user_id text NOT NULL,
    prayer_times boolean DEFAULT true NOT NULL,
    daily_amal boolean DEFAULT true NOT NULL,
    learning_activities boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.reminder_preferences OWNER TO ibadah_user;

--
-- Name: schedules; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.schedules (
    id text NOT NULL,
    user_id text NOT NULL,
    user_amol_id text,
    schedule_type text DEFAULT 'daily'::text NOT NULL,
    start_time text NOT NULL,
    end_time text NOT NULL,
    day_of_week integer,
    reminder_times text,
    timezone text DEFAULT 'UTC'::text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.schedules OWNER TO ibadah_user;

--
-- Name: screen_time_settings; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.screen_time_settings (
    id text NOT NULL,
    user_id text NOT NULL,
    screen_time_enabled boolean DEFAULT true NOT NULL,
    daily_limit_minutes integer,
    reminder_enabled boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.screen_time_settings OWNER TO ibadah_user;

--
-- Name: subscription_plans; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.subscription_plans (
    id text NOT NULL,
    plan_id text NOT NULL,
    name text NOT NULL,
    description text NOT NULL,
    price double precision,
    period text,
    features text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.subscription_plans OWNER TO ibadah_user;

--
-- Name: tasbih_lists; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.tasbih_lists (
    id text NOT NULL,
    user_id text,
    name text NOT NULL,
    default_count integer DEFAULT 33 NOT NULL,
    target_count integer,
    total_count integer DEFAULT 0 NOT NULL,
    points_per_count integer DEFAULT 1 NOT NULL,
    is_system_list boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.tasbih_lists OWNER TO ibadah_user;

--
-- Name: tasbih_sessions; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.tasbih_sessions (
    id text NOT NULL,
    user_id text NOT NULL,
    tasbih_list_id text,
    tasbih_name text NOT NULL,
    target_count integer DEFAULT 33 NOT NULL,
    current_count integer DEFAULT 0 NOT NULL,
    points_earned integer DEFAULT 0 NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    session_date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.tasbih_sessions OWNER TO ibadah_user;

--
-- Name: user_amol_reminders; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_amol_reminders (
    id text NOT NULL,
    user_amol_id text NOT NULL,
    reminder_time timestamp(3) without time zone NOT NULL,
    reminder_type text NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_amol_reminders OWNER TO ibadah_user;

--
-- Name: user_amol_schedules; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_amol_schedules (
    id text NOT NULL,
    user_amol_id text NOT NULL,
    schedule_type text NOT NULL,
    reminder_times text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_amol_schedules OWNER TO ibadah_user;

--
-- Name: user_amol_wishlist; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_amol_wishlist (
    id text NOT NULL,
    user_id text NOT NULL,
    amol_id text NOT NULL,
    notes text,
    priority text DEFAULT 'medium'::text NOT NULL,
    added_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_amol_wishlist OWNER TO ibadah_user;

--
-- Name: user_amols; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_amols (
    id text NOT NULL,
    user_id text NOT NULL,
    amol_id text NOT NULL,
    current_progress integer DEFAULT 0 NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp(3) without time zone,
    points_earned integer DEFAULT 0 NOT NULL,
    streak_count integer DEFAULT 0 NOT NULL,
    last_completed_date timestamp(3) without time zone,
    started_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_amols OWNER TO ibadah_user;

--
-- Name: user_dua_progress; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_dua_progress (
    id text NOT NULL,
    user_amol_id text NOT NULL,
    amol_dua_id text NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_dua_progress OWNER TO ibadah_user;

--
-- Name: user_duas; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_duas (
    id text NOT NULL,
    user_id text NOT NULL,
    dua_id text NOT NULL,
    is_favorite boolean DEFAULT true NOT NULL,
    read_count integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_duas OWNER TO ibadah_user;

--
-- Name: user_notification_settings; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_notification_settings (
    id text NOT NULL,
    user_id text NOT NULL,
    prayer_reminders boolean DEFAULT true NOT NULL,
    community_notifications boolean DEFAULT true NOT NULL,
    system_notifications boolean DEFAULT true NOT NULL,
    push_notifications boolean DEFAULT true NOT NULL,
    email_notifications boolean DEFAULT false NOT NULL,
    reminder_minutes_before integer DEFAULT 10 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_notification_settings OWNER TO ibadah_user;

--
-- Name: user_preferences; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_preferences (
    id text NOT NULL,
    user_id text NOT NULL,
    learning_focus text,
    app_notification boolean DEFAULT true NOT NULL,
    filtering boolean DEFAULT true NOT NULL,
    general_setting boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_preferences OWNER TO ibadah_user;

--
-- Name: user_quran_progress; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_quran_progress (
    id text NOT NULL,
    user_id text NOT NULL,
    surah_number integer NOT NULL,
    ayah_number integer NOT NULL,
    is_completed boolean DEFAULT false NOT NULL,
    completed_at timestamp(3) without time zone
);


ALTER TABLE public.user_quran_progress OWNER TO ibadah_user;

--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_sessions (
    id text NOT NULL,
    user_id text NOT NULL,
    refresh_token text NOT NULL,
    device_info text,
    ip_address text,
    is_active boolean DEFAULT true NOT NULL,
    expires_at timestamp(3) without time zone NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_sessions OWNER TO ibadah_user;

--
-- Name: user_subscriptions; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.user_subscriptions (
    id text NOT NULL,
    user_id text NOT NULL,
    plan_id text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    start_date timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    end_date timestamp(3) without time zone,
    auto_renew boolean DEFAULT true NOT NULL,
    payment_method text,
    transaction_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_subscriptions OWNER TO ibadah_user;

--
-- Name: users; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.users (
    id text NOT NULL,
    email text,
    phone text,
    password_hash text NOT NULL,
    account_type text DEFAULT 'INDIVIDUAL'::text NOT NULL,
    first_name text NOT NULL,
    last_name text NOT NULL,
    date_of_birth timestamp(3) without time zone,
    gender text DEFAULT 'MALE'::text NOT NULL,
    location_city text,
    location_country text,
    timezone text DEFAULT 'UTC'::text NOT NULL,
    profile_picture text,
    total_points integer DEFAULT 0 NOT NULL,
    is_verified boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    parent_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.users OWNER TO ibadah_user;

--
-- Name: ywtl_comments; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.ywtl_comments (
    id text NOT NULL,
    video_id text NOT NULL,
    user_id text NOT NULL,
    content text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.ywtl_comments OWNER TO ibadah_user;

--
-- Name: ywtl_likes; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.ywtl_likes (
    id text NOT NULL,
    video_id text NOT NULL,
    user_id text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.ywtl_likes OWNER TO ibadah_user;

--
-- Name: ywtl_videos; Type: TABLE; Schema: public; Owner: ibadah_user
--

CREATE TABLE public.ywtl_videos (
    id text NOT NULL,
    title text NOT NULL,
    description text,
    video_url text NOT NULL,
    thumbnail_url text,
    duration integer,
    views_count integer DEFAULT 0 NOT NULL,
    likes_count integer DEFAULT 0 NOT NULL,
    comments_count integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_by text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.ywtl_videos OWNER TO ibadah_user;

--
-- Data for Name: amol_categories; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.amol_categories (id, name, description, image_url, is_active, created_at, updated_at) FROM stdin;
cmkn1qs56001fxe2sz0jtn8y2	Worship	\N	\N	t	2026-01-20 20:28:28.026	2026-01-20 20:28:28.026
cmkn1ridq001gxe2sun1c277g	Charity & Donation	\N	\N	t	2026-01-20 20:29:02.03	2026-01-20 20:29:02.03
cmkn1si05001hxe2sd22jtuge	Family & Social Responsibility	\N	\N	t	2026-01-20 20:29:48.198	2026-01-20 20:29:48.198
cmkn1t7q1001ixe2symm9v12v	Personal Development & Ethics	\N	\N	t	2026-01-20 20:30:21.529	2026-01-20 20:30:21.529
cmkn1tjbe001jxe2sr65ugbb2	Ramadan	\N	\N	t	2026-01-20 20:30:36.554	2026-01-20 20:30:36.554
\.


--
-- Data for Name: amol_duas; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.amol_duas (id, amol_id, order_index, label, arabic_text, translation, reference, quran_ayah_id, surah_number, ayah_number, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: amol_groups; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.amol_groups (id, amol_id, name, description, created_by, target_count, current_progress, is_completed, completed_at, max_members, is_active, is_private, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: amol_juz_selections; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.amol_juz_selections (id, amol_id, juz_number, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: amol_quran_selections; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.amol_quran_selections (id, amol_id, selection_type, juz_number, surah_number, start_ayah_number, end_ayah_number, ayah_ids, metadata, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: amol_sub_categories; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.amol_sub_categories (id, name, description, image_url, is_active, created_at, updated_at, category_id) FROM stdin;
cmkn2qh13003hxe2sh2t4blg0	Widows & Single Mothers	\N	\N	t	2026-01-20 20:56:13.24	2026-01-20 20:56:13.24	cmkn1si05001hxe2sd22jtuge
cmkn2rtxu003jxe2snl26255j	Guests & Hospitality	Diyãfah in Islam	\N	t	2026-01-20 20:57:16.626	2026-01-20 20:57:16.626	cmkn1si05001hxe2sd22jtuge
cmkn2sk2b003lxe2seddwgfr8	Community Service & Volunteerism	\N	\N	t	2026-01-20 20:57:50.483	2026-01-20 20:57:50.483	cmkn1si05001hxe2sd22jtuge
cmkn205om001nxe2s4rkr8fl1	Sunnah	\N	\N	t	2026-01-20 20:35:45.479	2026-01-20 20:35:45.479	cmkn1qs56001fxe2sz0jtn8y2
cmkn2tat1003nxe2se104jnrz	Unity in Islam	\N	\N	t	2026-01-20 20:58:25.141	2026-01-20 20:58:25.141	cmkn1si05001hxe2sd22jtuge
cmkn214oh001pxe2s2x97pzw6	Nafl (Voluntary Worship)	\N	\N	t	2026-01-20 20:36:30.834	2026-01-20 20:36:30.834	cmkn1qs56001fxe2sz0jtn8y2
cmkn21w27001rxe2smsza8sx3	Dhikr	\N	\N	t	2026-01-20 20:37:06.32	2026-01-20 20:37:06.32	cmkn1qs56001fxe2sz0jtn8y2
cmkn22p4s001vxe2ss3qpqc4o	Voluntary Prayers & Fasts	\N	\N	t	2026-01-20 20:37:43.997	2026-01-20 20:37:43.997	cmkn1qs56001fxe2sz0jtn8y2
cmkn2u8bb003pxe2s9mfhuak0	Honesty & Integrity	\N	\N	t	2026-01-20 20:59:08.567	2026-01-20 20:59:08.567	cmkn1t7q1001ixe2symm9v12v
cmkn23iaq001xxe2s3d7lcc41	Spiritual Cleanliness & Taharah	\N	\N	t	2026-01-20 20:38:21.794	2026-01-20 20:38:21.794	cmkn1qs56001fxe2sz0jtn8y2
cmkn23rlf001zxe2sz1ynejrt	Ramadan	\N	\N	t	2026-01-20 20:38:33.844	2026-01-20 20:38:33.844	cmkn1qs56001fxe2sz0jtn8y2
cmkn24jdh0021xe2su43jen2n	Zakat Obligations	\N	\N	t	2026-01-20 20:39:09.845	2026-01-20 20:39:09.845	cmkn1ridq001gxe2sun1c277g
cmkn24xm30023xe2s7cy2hxuj	Voluntary Sadaqah	\N	\N	t	2026-01-20 20:39:28.299	2026-01-20 20:39:28.299	cmkn1ridq001gxe2sun1c277g
cmkn256pz0025xe2s75eyqlnp	Feeding Others	\N	\N	t	2026-01-20 20:39:40.103	2026-01-20 20:39:40.103	cmkn1ridq001gxe2sun1c277g
cmkn25gkz0027xe2s6ik8l4mk	Clothing & Essentials	\N	\N	t	2026-01-20 20:39:52.883	2026-01-20 20:39:52.883	cmkn1ridq001gxe2sun1c277g
cmkn1zsq9001lxe2smbdzglha	Fard (Obligatory Acts)	Obligatory Acts	\N	t	2026-01-20 20:35:28.69	2026-01-20 20:40:17.877	cmkn1qs56001fxe2sz0jtn8y2
cmkn26dph002bxe2svk6ogn73	Sadaqah Jariyah	\N	\N	t	2026-01-20 20:40:35.813	2026-01-20 20:40:35.813	cmkn1ridq001gxe2sun1c277g
cmkn27t7g002dxe2sfn34u0cy	Musjid & Islamic Institutions	\N	\N	t	2026-01-20 20:41:42.556	2026-01-20 20:41:42.556	cmkn1ridq001gxe2sun1c277g
cmkn280ax002fxe2s9v4qhny1	Family	\N	\N	t	2026-01-20 20:41:51.754	2026-01-20 20:41:51.754	cmkn1ridq001gxe2sun1c277g
cmkn25rxh0029xe2s4vbp72ul	Time & Skills	\N	\N	t	2026-01-20 20:40:07.589	2026-01-20 20:42:12.315	cmkn1ridq001gxe2sun1c277g
cmkn28z1z002hxe2s7fjx6dre	Emergency Relief & Crisis Response	\N	\N	t	2026-01-20 20:42:36.791	2026-01-20 20:42:36.791	cmkn1ridq001gxe2sun1c277g
cmkn29f88002jxe2so456gl2x	Neighbors & Local Community	\N	\N	t	2026-01-20 20:42:57.752	2026-01-20 20:42:57.752	cmkn1ridq001gxe2sun1c277g
cmkn29zpd002lxe2s78hx9ows	Supporting Students & Education	\N	\N	t	2026-01-20 20:43:24.29	2026-01-20 20:43:24.29	cmkn1ridq001gxe2sun1c277g
cmkn2aptn002nxe2s6rhrsn4x	Reverts & New Muslims	\N	\N	t	2026-01-20 20:43:58.14	2026-01-20 20:43:58.14	cmkn1ridq001gxe2sun1c277g
cmkn2b9uz002pxe2s997hsmb6	Animal Welfare & Environment	\N	\N	t	2026-01-20 20:44:24.108	2026-01-20 20:44:24.108	cmkn1ridq001gxe2sun1c277g
cmkn2br1x002rxe2sfzdwf7l0	Supporting Orphans & Vulnerable Children	\N	\N	t	2026-01-20 20:44:46.389	2026-01-20 20:44:46.389	cmkn1ridq001gxe2sun1c277g
cmkn2c69w002txe2s7slv2bcf	Visiting the Sick & Supporting the Needy	\N	\N	t	2026-01-20 20:45:06.116	2026-01-20 20:45:06.116	cmkn1ridq001gxe2sun1c277g
cmkn2coja002vxe2st6jq6syc	Funding Community Infrastructure & Projects	\N	\N	t	2026-01-20 20:45:29.782	2026-01-20 20:45:29.782	cmkn1ridq001gxe2sun1c277g
cmkn2f9he002xxe2sueuyixfy	Right & Duties Towards Parents	\N	\N	t	2026-01-20 20:47:30.242	2026-01-20 20:47:30.242	cmkn1si05001hxe2sd22jtuge
cmkn2hjq20031xe2szk1g4fql	Husband’s Rights & Duties	\N	\N	t	2026-01-20 20:49:16.826	2026-01-20 20:49:16.826	cmkn1si05001hxe2sd22jtuge
cmkn2hvoc0033xe2sctsyu0eg	Wife’s Rights & Duties	\N	\N	t	2026-01-20 20:49:32.316	2026-01-20 20:49:32.316	cmkn1si05001hxe2sd22jtuge
cmkn2ich00035xe2sbnrqmju4	Du’a for Spouse	\N	\N	t	2026-01-20 20:49:54.084	2026-01-20 20:49:54.084	cmkn1si05001hxe2sd22jtuge
cmkn2g2se002zxe2s14arbqvd	Du’as To Recite for Parents	\N	\N	t	2026-01-20 20:48:08.223	2026-01-20 20:50:42.175	cmkn1si05001hxe2sd22jtuge
cmkn22894001txe2sbi78hlhg	Supplication Du’a	\N	\N	t	2026-01-20 20:37:22.121	2026-01-20 20:50:58.475	cmkn1qs56001fxe2sz0jtn8y2
cmkn2lea10037xe2smhweyoog	Rights & Duties Towards Children	\N	\N	t	2026-01-20 20:52:16.393	2026-01-20 20:52:16.393	cmkn1si05001hxe2sd22jtuge
cmkn2m7pn0039xe2sqo32sj4y	Relatives & Kinship (Silat ar-Rahm)	\N	\N	t	2026-01-20 20:52:54.54	2026-01-20 20:52:54.54	cmkn1si05001hxe2sd22jtuge
cmkn2mzbn003bxe2sdsw4kgk8	Du’as To Recite for Relatives & Kinship	\N	\N	t	2026-01-20 20:53:30.323	2026-01-20 20:53:30.323	cmkn1si05001hxe2sd22jtuge
cmkn2nyaz003dxe2seg7gooa4	Neighbor’s Rights	\N	\N	t	2026-01-20 20:54:15.659	2026-01-20 20:54:15.659	cmkn1si05001hxe2sd22jtuge
cmkn2q1z0003fxe2sd4eai5hf	Orphans & Vulnerable Children	Allah ﷻ gives a very high status to orphans. Caring for them is a direct path to Jannah and neglecting or oppressing them is a grave sin.	\N	t	2026-01-20 20:55:53.725	2026-01-20 20:55:53.725	cmkn1si05001hxe2sd22jtuge
cmkn2v2bn003rxe2sdqj9g0ek	Patience & Perseverance (Şabr)	\N	\N	t	2026-01-20 20:59:47.459	2026-01-20 20:59:47.459	cmkn1t7q1001ixe2symm9v12v
cmkn2vr1d003txe2sb354k9on	Gratitude (Shukr)	\N	\N	t	2026-01-20 21:00:19.49	2026-01-20 21:00:19.49	cmkn1t7q1001ixe2symm9v12v
cmkn2wo8y003vxe2sv9u7567o	Humility & Modesty (Tawãdu Hayã)	\N	\N	t	2026-01-20 21:01:02.531	2026-01-20 21:01:02.531	cmkn1si05001hxe2sd22jtuge
cmkn2xbjx003xxe2syf1tlt7e	Avoiding Major Sins (Kahã’ir)	\N	\N	t	2026-01-20 21:01:32.733	2026-01-20 21:01:32.733	cmkn1t7q1001ixe2symm9v12v
cmkn2y27w003zxe2sp92tfkaz	Controlling Anger	\N	\N	t	2026-01-20 21:02:07.292	2026-01-20 21:02:07.292	cmkn1t7q1001ixe2symm9v12v
cmkn2yjqg0041xe2s8sfixx9t	Truthfulness & Trustworthiness	\N	\N	t	2026-01-20 21:02:29.992	2026-01-20 21:02:29.992	cmkn1t7q1001ixe2symm9v12v
cmkn2ze7w0043xe2s9mhvojbe	Repentance & Forgiveness (Tawbah & Magfirah)	\N	\N	t	2026-01-20 21:03:09.5	2026-01-20 21:03:09.5	cmkn1t7q1001ixe2symm9v12v
cmkn30hj60045xe2sjrp4n5ik	Contentment & Simplicity (Qanãah & Zudh)	\N	\N	t	2026-01-20 21:04:00.45	2026-01-20 21:04:00.45	cmkn1t7q1001ixe2symm9v12v
cmkn3158y0047xe2sc53d33rw	Sincerity (Ikhlãs)	\N	\N	t	2026-01-20 21:04:31.187	2026-01-20 21:04:31.187	cmkn1t7q1001ixe2symm9v12v
cmkn37uwi0049xe2s5av6rlig	Prayers & Special Prayers	\N	\N	t	2026-01-20 21:09:44.37	2026-01-20 21:09:44.37	cmkn1tjbe001jxe2sr65ugbb2
cmkn38wqs004bxe2so4svq31l	Du’as	\N	\N	t	2026-01-20 21:10:33.412	2026-01-20 21:10:33.412	cmkn1tjbe001jxe2sr65ugbb2
\.


--
-- Data for Name: amols; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.amols (id, category_id, title, description, image_url, target_count, target_unit, reward_points, amol_type, completion_type, is_active, can_group, created_by, amol_data, created_at, updated_at, sub_category_id) FROM stdin;
cmkn5650y004dxe2sd7gmgs7i	cmkn1qs56001fxe2sz0jtn8y2	Pray Fajr Daily	<p><strong>Explanation:</strong>&nbsp;</p><p>Salah&nbsp;(prayer)&nbsp;is&nbsp;the&nbsp;second&nbsp;pillar&nbsp;of&nbsp;Islam.&nbsp;It&nbsp;connects&nbsp;the&nbsp;servant&nbsp;with&nbsp;Allah&nbsp;and&nbsp;must&nbsp;be&nbsp;performed&nbsp;five&nbsp;times&nbsp;daily:&nbsp;Fajr,&nbsp;Dhuhr,&nbsp;Asr,&nbsp;Maghrib,&nbsp;and&nbsp;Isha.</p><p></p><p><strong>Quran&nbsp;Reference:&nbsp;</strong></p><p>&quot;Indeed,&nbsp;prayer&nbsp;has&nbsp;been&nbsp;decreed&nbsp;upon&nbsp;the&nbsp;believers&nbsp;a&nbsp;decree&nbsp;of&nbsp;specified&nbsp;tines.&quot;&nbsp;(Surah&nbsp;An-Nisa&nbsp;4:103)</p><p></p><p><strong>Hadith&nbsp;Reference:</strong></p><p>“Islam&nbsp;is&nbsp;built&nbsp;on&nbsp;five:&nbsp;testifying&nbsp;that&nbsp;there&nbsp;is&nbsp;no&nbsp;god&nbsp;but&nbsp;Allah&nbsp;and&nbsp;Muhammad&nbsp;is&nbsp;the&nbsp;Messenger&nbsp;of&nbsp;Allah,&nbsp;establishing&nbsp;prayer…”&nbsp;(Sahih&nbsp;al-Bukhari8,&nbsp;Sahih&nbsp;Muslim&nbsp;16)</p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768946663407.jpeg	1	count	200	prayer	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 22:04:23.411	2026-01-20 22:04:23.411	cmkn1zsq9001lxe2smbdzglha
cmkn5x61s004fxe2s3taibez5	cmkn1qs56001fxe2sz0jtn8y2	Pray Dhuhr Daily	<p><strong>Explanation:</strong></p><p>Salah&nbsp;(prayer)&nbsp;is&nbsp;the&nbsp;second&nbsp;pillar&nbsp;of&nbsp;Islam.&nbsp;It&nbsp;connects&nbsp;the&nbsp;servant&nbsp;with&nbsp;Allah&nbsp;and&nbsp;must&nbsp;be&nbsp;performed&nbsp;five&nbsp;times&nbsp;daily:&nbsp;Fajr,&nbsp;Dhuhr,&nbsp;Asr,&nbsp;Maghrib,&nbsp;and&nbsp;Isha.</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p>&quot;Indeed,&nbsp;prayer&nbsp;has&nbsp;been&nbsp;decreed&nbsp;upon&nbsp;the&nbsp;believers&nbsp;a&nbsp;decree&nbsp;of&nbsp;specified&nbsp;tines.&quot;&nbsp;(Surah&nbsp;An-Nisa&nbsp;4:103)</p><p></p><p><strong>Hadith&nbsp;Reference:</strong></p><p>“Islam&nbsp;is&nbsp;built&nbsp;on&nbsp;five:&nbsp;testifying&nbsp;that&nbsp;there&nbsp;is&nbsp;no&nbsp;god&nbsp;but&nbsp;Allah&nbsp;and&nbsp;Muhammad&nbsp;is&nbsp;the&nbsp;Messenger&nbsp;of&nbsp;Allah,&nbsp;establishing&nbsp;prayer…”&nbsp;(Sahih&nbsp;al-Bukhari8,&nbsp;Sahih&nbsp;Muslim&nbsp;16).</p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768947924446.jpeg	1	count	200	prayer	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 22:25:24.448	2026-01-20 22:25:24.448	cmkn1zsq9001lxe2smbdzglha
cmkn6086m004hxe2swt04g9y5	cmkn1qs56001fxe2sz0jtn8y2	Pray Asr Daily	<p><strong>Explanation:&nbsp;</strong></p><p>Salah&nbsp;(prayer)&nbsp;is&nbsp;the&nbsp;second&nbsp;pillar&nbsp;of&nbsp;Islam.&nbsp;It&nbsp;connects&nbsp;the&nbsp;servant&nbsp;with&nbsp;Allah&nbsp;and&nbsp;must&nbsp;be&nbsp;performed&nbsp;five&nbsp;times&nbsp;daily:&nbsp;Fajr,&nbsp;Dhuhr,&nbsp;Asr,&nbsp;Maghrib,&nbsp;and&nbsp;Isha.</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p>&quot;Indeed,&nbsp;prayer&nbsp;has&nbsp;been&nbsp;decreed&nbsp;upon&nbsp;the&nbsp;believers&nbsp;a&nbsp;decree&nbsp;of&nbsp;specified&nbsp;tines.&quot;&nbsp;(Surah&nbsp;An-Nisa&nbsp;4:103)</p><p></p><p><strong>Hadith&nbsp;Reference:</strong></p><p>“Islam&nbsp;is&nbsp;built&nbsp;on&nbsp;five:&nbsp;testifying&nbsp;that&nbsp;there&nbsp;is&nbsp;no&nbsp;god&nbsp;but&nbsp;Allah&nbsp;and&nbsp;Muhammad&nbsp;is&nbsp;the&nbsp;Messenger&nbsp;of&nbsp;Allah,&nbsp;establishing&nbsp;prayer…”&nbsp;(Sahih&nbsp;al-Bukhari8,&nbsp;Sahih&nbsp;Muslim&nbsp;16).</p><p></p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768948067180.jpeg	1	count	200	prayer	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 22:27:47.182	2026-01-20 22:27:47.182	cmkn1zsq9001lxe2smbdzglha
cmkn63vez004jxe2stb9g4j00	cmkn1qs56001fxe2sz0jtn8y2	Pray Maghrib Daily	<p><strong>Explanation:</strong></p><p>Salah&nbsp;(prayer)&nbsp;is&nbsp;the&nbsp;second&nbsp;pillar&nbsp;of&nbsp;Islam.&nbsp;It&nbsp;connects&nbsp;the&nbsp;servant&nbsp;with&nbsp;Allah&nbsp;and&nbsp;must&nbsp;be&nbsp;performed&nbsp;five&nbsp;times&nbsp;daily:&nbsp;Fajr,&nbsp;Dhuhr,&nbsp;Asr,&nbsp;Maghrib,&nbsp;and&nbsp;Isha.</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p>&quot;Indeed,&nbsp;prayer&nbsp;has&nbsp;been&nbsp;decreed&nbsp;upon&nbsp;the&nbsp;believers&nbsp;a&nbsp;decree&nbsp;of&nbsp;specified&nbsp;tines.&quot;&nbsp;(Surah&nbsp;An-Nisa&nbsp;4:103)</p><p></p><p><strong>Hadith&nbsp;Reference:&nbsp;</strong></p><p>“Islam&nbsp;is&nbsp;built&nbsp;on&nbsp;five:&nbsp;testifying&nbsp;that&nbsp;there&nbsp;is&nbsp;no&nbsp;god&nbsp;but&nbsp;Allah&nbsp;and&nbsp;Muhammad&nbsp;is&nbsp;the&nbsp;Messenger&nbsp;of&nbsp;Allah,&nbsp;establishing&nbsp;prayer…”&nbsp;(Sahih&nbsp;al-Bukhari8,&nbsp;Sahih&nbsp;Muslim&nbsp;16).</p><p></p><p></p><p></p><p></p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768948237258.jpeg	1	count	200	prayer	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 22:30:37.26	2026-01-20 22:30:37.26	cmkn1zsq9001lxe2smbdzglha
cmkn6i826004lxe2suyza3goi	cmkn1qs56001fxe2sz0jtn8y2	Pray Isha Daily	<p><strong>Explanation:&nbsp;</strong></p><p>Salah&nbsp;(prayer)&nbsp;is&nbsp;the&nbsp;second&nbsp;pillar&nbsp;of&nbsp;Islam.&nbsp;It&nbsp;connects&nbsp;the&nbsp;servant&nbsp;with&nbsp;Allah&nbsp;and&nbsp;must&nbsp;be&nbsp;performed&nbsp;five&nbsp;times&nbsp;daily:&nbsp;Fajr,&nbsp;Dhuhr,&nbsp;Asr,&nbsp;Maghrib,&nbsp;and&nbsp;Isha.</p><p></p><p><strong>Quran&nbsp;Reference:&nbsp;</strong></p><p>&quot;Indeed,&nbsp;prayer&nbsp;has&nbsp;been&nbsp;decreed&nbsp;upon&nbsp;the&nbsp;believers&nbsp;a&nbsp;decree&nbsp;of&nbsp;specified&nbsp;tines.&quot;&nbsp;(Surah&nbsp;An-Nisa&nbsp;4:103)</p><p></p><p><strong>Hadith&nbsp;Reference:&nbsp;</strong></p><p>“Islam&nbsp;is&nbsp;built&nbsp;on&nbsp;five:&nbsp;testifying&nbsp;that&nbsp;there&nbsp;is&nbsp;no&nbsp;god&nbsp;but&nbsp;Allah&nbsp;and&nbsp;Muhammad&nbsp;is&nbsp;the&nbsp;Messenger&nbsp;of&nbsp;Allah,&nbsp;establishing&nbsp;prayer…”&nbsp;(Sahih&nbsp;al-Bukhari8,&nbsp;Sahih&nbsp;Muslim&nbsp;16).</p><p></p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768948906828.jpeg	1	count	200	prayer	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 22:41:46.83	2026-01-20 22:41:46.83	cmkn1zsq9001lxe2smbdzglha
cmkn7jo1e004nxe2sikzk4py5	cmkn1qs56001fxe2sz0jtn8y2	Perform Wudu Before Prayer	<p><strong>Explanation:</strong></p><p>Wudu&nbsp;is&nbsp;a&nbsp;purification&nbsp;process&nbsp;required&nbsp;before&nbsp;prayer,&nbsp;symbolizing&nbsp;physical&nbsp;and&nbsp;spiritual&nbsp;cleanliness</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p><span style="color: rgb(17, 17, 17);">“O&nbsp;you&nbsp;who&nbsp;believe,&nbsp;when&nbsp;you&nbsp;rise&nbsp;to&nbsp;perform&nbsp;prayer,&nbsp;wash&nbsp;your&nbsp;faces&nbsp;and&nbsp;your&nbsp;arms&nbsp;to&nbsp;the&nbsp;elbows…”&nbsp;(Surah&nbsp;Al-Ma’idah&nbsp;5:6)</span></p><p></p><p><strong>Hadith&nbsp;Reference:</strong></p><p>“Allah&nbsp;does&nbsp;not&nbsp;accept&nbsp;a&nbsp;prayer&nbsp;that&nbsp;was&nbsp;not&nbsp;performed&nbsp;in&nbsp;a&nbsp;state&nbsp;of&nbsp;purity.”&nbsp;(Sahih&nbsp;Muslim&nbsp;224)</p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768950653802.jpeg	1	count	100	action	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 23:10:53.81	2026-01-20 23:10:53.81	cmkn1zsq9001lxe2smbdzglha
cmkn82lhf004pxe2smxet383l	cmkn1qs56001fxe2sz0jtn8y2	Make Ghusl After Impurity	<p><strong>Explanation:</strong></p><p>A&nbsp;full-body&nbsp;ritual&nbsp;purification&nbsp;is&nbsp;required&nbsp;after&nbsp;major&nbsp;impurity&nbsp;such&nbsp;as&nbsp;intercourse&nbsp;or&nbsp;menstruation</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p><span style="color: rgb(17, 17, 17);">“And&nbsp;if&nbsp;you&nbsp;are&nbsp;in&nbsp;a&nbsp;state&nbsp;of&nbsp;janabah,&nbsp;then&nbsp;purify&nbsp;yourselves.”&nbsp;(Surah&nbsp;Al-Ma’idah&nbsp;5:6)</span></p><p></p><p><strong>Hadith&nbsp;Reference:&nbsp;</strong></p><p><span style="color: rgb(17, 17, 17);">“When&nbsp;a&nbsp;man&nbsp;sits&nbsp;between&nbsp;the&nbsp;four&nbsp;parts&nbsp;of&nbsp;a&nbsp;woman&nbsp;and&nbsp;has&nbsp;intercourse,&nbsp;ghusl&nbsp;becomes&nbsp;obligatory.”&nbsp;(Sahih&nbsp;Muslim&nbsp;349)</span></p><p></p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768951536961.jpeg	1	count	100	action	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 23:25:36.964	2026-01-20 23:25:36.964	cmkn1zsq9001lxe2smbdzglha
cmkn8ib92004rxe2smouj7hao	cmkn1qs56001fxe2sz0jtn8y2	Fast During Ramadan	<p><strong>Explanation:</strong></p><p>Fasting&nbsp;in&nbsp;Ramadan&nbsp;is&nbsp;a&nbsp;pillar&nbsp;of&nbsp;Islam.&nbsp;It&nbsp;trains&nbsp;self-discipline&nbsp;and&nbsp;gratitude.</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p>“O&nbsp;you&nbsp;who&nbsp;have&nbsp;believed,&nbsp;decreed&nbsp;upon&nbsp;you&nbsp;is&nbsp;fasting&nbsp;as&nbsp;it&nbsp;was&nbsp;decreed&nbsp;upon&nbsp;those&nbsp;before&nbsp;you…”&nbsp;(Surah&nbsp;Al-Baqarah&nbsp;2:182)</p><p></p><p><strong>Hadith&nbsp;Reference:&nbsp;</strong></p><p>“Islam&nbsp;is&nbsp;built&nbsp;on&nbsp;five…&nbsp;fasting&nbsp;the&nbsp;month&nbsp;of&nbsp;Ramadan.”&nbsp;(Sahih&nbsp;al-Bukhari&nbsp;8,&nbsp;Sahih&nbsp;Muslim&nbsp;16)</p><p></p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768952270196.jpeg	1	count	1200	action	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 23:37:50.198	2026-01-20 23:37:50.198	cmkn1zsq9001lxe2smbdzglha
cmkn8xxjo004txe2ss3sexrtv	cmkn1qs56001fxe2sz0jtn8y2	Pay Zakat (If Eligible)	<p><strong>Explanation:</strong></p><p>Zakat&nbsp;is&nbsp;obligatory&nbsp;charity&nbsp;on&nbsp;wealth&nbsp;above&nbsp;the&nbsp;nisab&nbsp;threshold.&nbsp;It&nbsp;purifies&nbsp;wealth&nbsp;and&nbsp;supports&nbsp;the&nbsp;community.</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p>“And&nbsp;establish&nbsp;prayer&nbsp;and&nbsp;give&nbsp;zakah,&nbsp;and&nbsp;whatever&nbsp;good&nbsp;you&nbsp;put&nbsp;forward&nbsp;for&nbsp;yourselves—you&nbsp;will&nbsp;find&nbsp;it&nbsp;with&nbsp;Allah.”&nbsp;(Surah&nbsp;Al-Baqarah&nbsp;2:110)</p><p></p><p><strong>Hadith&nbsp;Reference:</strong></p><p>“Islam&nbsp;is&nbsp;built&nbsp;on&nbsp;five…&nbsp;giving&nbsp;zakah.”&nbsp;(Sahih&nbsp;al-Bukhari&nbsp;8,&nbsp;Sahih&nbsp;Muslim&nbsp;16)</p><p></p><p></p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768952998930.jpeg	1	count	3000	action	one_time	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 23:49:58.933	2026-01-20 23:49:58.933	cmkn1zsq9001lxe2smbdzglha
cmkn971rz004vxe2spesoy9nh	cmkn1qs56001fxe2sz0jtn8y2	Attend Jumuah (for men)	<p><strong>Explanation:</strong></p><p>Friday&nbsp;prayer&nbsp;is&nbsp;a&nbsp;communal&nbsp;obligation&nbsp;for&nbsp;adult&nbsp;men&nbsp;and&nbsp;a&nbsp;substitute&nbsp;for&nbsp;Dhuhr</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p>“O&nbsp;you&nbsp;who&nbsp;believe!&nbsp;When&nbsp;the&nbsp;call&nbsp;is&nbsp;proclaimed&nbsp;for&nbsp;the&nbsp;prayer&nbsp;on&nbsp;Friday…&nbsp;leave&nbsp;off&nbsp;trade.”&nbsp;(Surah&nbsp;Al-Jumu’ah&nbsp;62:9)</p><p></p><p><strong>Hadith&nbsp;Reference:</strong></p><p>“Whoever&nbsp;leaves&nbsp;three&nbsp;Jumu’ahs&nbsp;out&nbsp;of&nbsp;negligence,&nbsp;Allah&nbsp;will&nbsp;place&nbsp;a&nbsp;seal&nbsp;over&nbsp;his&nbsp;heart.”&nbsp;&nbsp;(Sahih&nbsp;Muslim&nbsp;865)</p>	\N	1	count	1500	action	weekly_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-20 23:57:04.319	2026-01-20 23:57:04.319	cmkn1zsq9001lxe2smbdzglha
cmknbpvcm004xxe2ssugrff0t	cmkn1qs56001fxe2sz0jtn8y2	*****Recite Surah Fatiha in Every Rakah	<p><strong>Explanation:</strong></p><p>“Whoever&nbsp;leaves&nbsp;three&nbsp;Jumu’ahs&nbsp;out&nbsp;of&nbsp;negligence,&nbsp;Allah&nbsp;will&nbsp;place&nbsp;a&nbsp;seal&nbsp;over&nbsp;his&nbsp;heart.”&nbsp;(Sahih&nbsp;Muslim&nbsp;865)</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p>“So&nbsp;recite&nbsp;what&nbsp;is&nbsp;easy&nbsp;[for&nbsp;you]&nbsp;of&nbsp;the&nbsp;Qur’an.”&nbsp;(Surah&nbsp;Al-Muzzammil&nbsp;73:20)</p><p></p><p><strong>Hadith&nbsp;Reference:</strong></p><p>“Whoever&nbsp;prays&nbsp;and&nbsp;does&nbsp;not&nbsp;recite&nbsp;the&nbsp;Opening&nbsp;of&nbsp;the&nbsp;Book&nbsp;(Al-Fatiha),&nbsp;his&nbsp;prayer&nbsp;is&nbsp;incomplete.”&nbsp;(Sahih&nbsp;Muslim&nbsp;394)</p><p></p>	https://api.ibadahpro.org/uploads/amol-images/amol_1768957661684.jpeg	1	count	10	action	daily_reset	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-21 01:07:41.686	2026-01-21 01:07:41.686	cmkn1zsq9001lxe2smbdzglha
cmkym2m7100075n0x1d92f7cj	cmkn1qs56001fxe2sz0jtn8y2	Believing In All The Pillars of Islam	<p>The&nbsp;5&nbsp;Pillars&nbsp;of&nbsp;Islam:&nbsp;</p><ol><li>Shahãdah&nbsp;(Declaration&nbsp;of&nbsp;Faith&nbsp;</li><li>Salãh&nbsp;(Prayer)</li><li>Zakat&nbsp;(Charity)</li><li>Sawm&nbsp;(Fasting&nbsp;in&nbsp;Ramadan)</li><li>Hajj&nbsp;(Pilgrimage&nbsp;to&nbsp;Makkah)</li></ol><p></p><p><strong>Explanation:&nbsp;</strong></p><p>Iman&nbsp;is&nbsp;belief&nbsp;in&nbsp;Allah,&nbsp;His&nbsp;angels,&nbsp;His&nbsp;books,&nbsp;His&nbsp;messengers,&nbsp;the&nbsp;Last&nbsp;Day,&nbsp;and&nbsp;divine&nbsp;decree</p><p></p><p><strong>Quran&nbsp;Reference:&nbsp;</strong></p><p>“The&nbsp;Messenger&nbsp;has&nbsp;believed&nbsp;in&nbsp;what&nbsp;was&nbsp;revealed&nbsp;to&nbsp;him&nbsp;from&nbsp;his&nbsp;Lord,&nbsp;and&nbsp;[so&nbsp;have]&nbsp;the&nbsp;believers…”&nbsp;(Surah&nbsp;Al-Baqarah&nbsp;2:285)</p><p></p><p><strong>Hadith&nbsp;Reference:&nbsp;</strong></p><p>“Iman&nbsp;is&nbsp;to&nbsp;believe&nbsp;in&nbsp;Allah,&nbsp;His&nbsp;angels,&nbsp;His&nbsp;books,&nbsp;His&nbsp;messengers,&nbsp;the&nbsp;Last&nbsp;Day,&nbsp;and&nbsp;Qadar.”&nbsp;(Sahih&nbsp;Muslim&nbsp;8)</p>	\N	1	count	10000	action	one_time	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-28 22:43:00.445	2026-01-28 22:43:00.445	cmkn1zsq9001lxe2smbdzglha
cmkyme9vp00095n0x4fvnni8d	cmkn1qs56001fxe2sz0jtn8y2	Perform Hajj (if able)	<p>Explanation:&nbsp;</p><p>Hajj&nbsp;is&nbsp;obligatory&nbsp;once&nbsp;in&nbsp;a&nbsp;lifetime&nbsp;for&nbsp;those&nbsp;who&nbsp;are&nbsp;physically&nbsp;and&nbsp;financially&nbsp;able</p><p></p><p>Quran&nbsp;Reference:&nbsp;</p><p>“Pilgrimage&nbsp;to&nbsp;the&nbsp;House&nbsp;is&nbsp;a&nbsp;duty&nbsp;owed&nbsp;to&nbsp;Allah&nbsp;by&nbsp;all&nbsp;who&nbsp;can&nbsp;afford&nbsp;it.”&nbsp;(Surah&nbsp;Aal-Imran&nbsp;3:97)</p><p></p><p>Hadith&nbsp;Reference:&nbsp;</p><p>“Islam&nbsp;is&nbsp;built&nbsp;on&nbsp;five…&nbsp;pilgrimage&nbsp;to&nbsp;the&nbsp;House.”&nbsp;(Sahih&nbsp;al-Bukhari&nbsp;8,&nbsp;Sahih&nbsp;Muslim&nbsp;16)</p>	\N	1	count	5000	action	one_time	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-28 22:52:04.357	2026-01-28 22:52:04.357	cmkn1zsq9001lxe2smbdzglha
cmkymr3sd000b5n0xamrdhebp	cmkn1qs56001fxe2sz0jtn8y2	Obey Allah and His Messenger	<p><strong>Explanation:&nbsp;</strong></p><p>Obedience&nbsp;to&nbsp;both&nbsp;Allah&nbsp;and&nbsp;His&nbsp;Prophet&nbsp;is&nbsp;a&nbsp;core&nbsp;condition&nbsp;of&nbsp;faith.</p><p></p><p><strong>Quran&nbsp;Reference:</strong></p><p>“Whoever&nbsp;obeys&nbsp;the&nbsp;Messenger&nbsp;has&nbsp;obeyed&nbsp;Allah.”&nbsp;(Surah&nbsp;An-Nisa&nbsp;4:80)</p><p></p><p><strong>Hadith&nbsp;Reference:&nbsp;</strong></p><p>“All&nbsp;of&nbsp;my&nbsp;ummah&nbsp;will&nbsp;enter&nbsp;Paradise&nbsp;except&nbsp;those&nbsp;who&nbsp;refuse…&nbsp;Whoever&nbsp;obeys&nbsp;me&nbsp;enters&nbsp;Paradise.”&nbsp;(Sahih&nbsp;al-Bukhari&nbsp;7280)</p>	\N	1	count	15000	action	one_time	t	f	cmk8ow6bt0004xe2sl2qlfvmm	\N	2026-01-28 23:02:02.989	2026-01-28 23:02:02.989	cmkn1zsq9001lxe2smbdzglha
\.


--
-- Data for Name: comment_likes; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.comment_likes (id, comment_id, user_id, created_at) FROM stdin;
\.


--
-- Data for Name: community_posts; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.community_posts (id, user_id, title, content, post_type, media_urls, tags, is_public, likes_count, comments_count, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: conversations; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.conversations (id, user_id, title, category, is_active, message_count, last_message_at, metadata, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: daily_prayer_completions; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.daily_prayer_completions (id, user_amol_id, prayer_type, completion_date, prayer_start_time, prayer_end_time, is_completed, completed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: dhikr_logs; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.dhikr_logs (id, user_id, dhikr_id, count, date) FROM stdin;
\.


--
-- Data for Name: dhikrs; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.dhikrs (id, amol_id, title, description, target_count, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: duas; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.duas (id, title, arabic_text, transliteration, translation, category, source, audio_url, read_count, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: feedback; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.feedback (id, user_id, message_id, conversation_id, rating, feedback_type, comment, categories, is_resolved, created_at) FROM stdin;
\.


--
-- Data for Name: group_invitations; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.group_invitations (id, group_id, inviter_id, invitee_id, status, invited_at, responded_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: group_members; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.group_members (id, group_id, user_id, contribution, points_earned, joined_at, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.messages (id, conversation_id, user_id, content, message_type, is_from_user, ai_model, sources, metadata, is_edited, edit_history, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.notifications (id, user_id, title, message, notification_type, data, is_read, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: otp_verifications; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.otp_verifications (id, user_id, otp_code, otp_type, expires_at, is_used, created_at) FROM stdin;
cmk1f7118000413wgc5s9che4	cmk1f710y000013wge41aqmg4	1329	REGISTRATION	2026-01-05 17:24:05.18	f	2026-01-05 17:14:05.181
cmk8ow6c10008xe2svsssyvpd	cmk8ow6bt0004xe2sl2qlfvmm	2954	REGISTRATION	2026-01-10 19:29:58.225	f	2026-01-10 19:19:58.226
\.


--
-- Data for Name: payment_transactions; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.payment_transactions (id, user_id, subscription_id, amount, currency, payment_method, transaction_id, status, metadata, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: post_comments; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.post_comments (id, post_id, user_id, parent_comment_id, content, likes_count, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: post_likes; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.post_likes (id, post_id, user_id, created_at) FROM stdin;
\.


--
-- Data for Name: prayer_logs; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.prayer_logs (id, user_id, prayer_name, prayer_date, prayer_time, notes, created_at) FROM stdin;
\.


--
-- Data for Name: prayer_times; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.prayer_times (id, user_id, date, fajr_time, sunrise_time, dhuhr_time, asr_time, maghrib_time, isha_time, calculation_method, latitude, longitude, created_at, updated_at) FROM stdin;
cmkvhp4ic0051xe2s87jpeykq	cmk1f710y000013wge41aqmg4	2026-01-26 00:00:00	2026-01-26 05:25:00	2026-01-26 06:43:00	2026-01-26 12:14:00	2026-01-26 15:22:00	2026-01-26 17:45:00	2026-01-26 18:58:00	MWL	23.1305494	89.6476686	2026-01-26 18:17:14.004	2026-01-26 18:42:21.086
\.


--
-- Data for Name: push_notification_tokens; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.push_notification_tokens (id, user_id, device_token, device_type, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: qibla_locations; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.qibla_locations (id, user_id, location_name, latitude, longitude, qibla_direction, is_favorite, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: quran_ayahs; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.quran_ayahs (id, global_number, surah_number, ayah_number, arabic_text, audio_url, translations, juz_number, manzil, page_number, ruku, is_sajda, hizb_quarter, point, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: quran_group_assignments; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.quran_group_assignments (id, member_id, juz_number, is_completed, completed_ayahs, last_read_ayah, updated_at) FROM stdin;
\.


--
-- Data for Name: quran_group_members; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.quran_group_members (id, group_id, user_id, role, status, invited_by, is_completed, completed_at, joined_at) FROM stdin;
\.


--
-- Data for Name: quran_groups; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.quran_groups (id, name, description, created_by, max_members, current_members, assignment_mode, is_active, is_private, is_completed, completed_at, goal_completion_date, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: quran_juz; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.quran_juz (id, number, name, surah_count, start_surah_number, start_ayah_number, end_surah_number, end_ayah_number, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: quran_surahs; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.quran_surahs (id, number, name_arabic, name_english, english_name_translation, revelation_type, ayah_count, total_points, hadith, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: reminder_preferences; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.reminder_preferences (id, user_id, prayer_times, daily_amal, learning_activities, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: schedules; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.schedules (id, user_id, user_amol_id, schedule_type, start_time, end_time, day_of_week, reminder_times, timezone, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: screen_time_settings; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.screen_time_settings (id, user_id, screen_time_enabled, daily_limit_minutes, reminder_enabled, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: subscription_plans; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.subscription_plans (id, plan_id, name, description, price, period, features, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: tasbih_lists; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.tasbih_lists (id, user_id, name, default_count, target_count, total_count, points_per_count, is_system_list, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: tasbih_sessions; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.tasbih_sessions (id, user_id, tasbih_list_id, tasbih_name, target_count, current_count, points_earned, is_completed, session_date, completed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_amol_reminders; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_amol_reminders (id, user_amol_id, reminder_time, reminder_type, is_completed, completed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_amol_schedules; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_amol_schedules (id, user_amol_id, schedule_type, reminder_times, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_amol_wishlist; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_amol_wishlist (id, user_id, amol_id, notes, priority, added_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_amols; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_amols (id, user_id, amol_id, current_progress, is_completed, completed_at, points_earned, streak_count, last_completed_date, started_at, created_at, updated_at) FROM stdin;
cmkvinftu0055xe2s6dlyzjqb	cmk1f710y000013wge41aqmg4	cmkn8ib92004rxe2smouj7hao	0	f	\N	0	0	\N	2026-01-26 18:43:54.978	2026-01-26 18:43:54.979	2026-01-26 18:43:54.979
\.


--
-- Data for Name: user_dua_progress; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_dua_progress (id, user_amol_id, amol_dua_id, is_completed, completed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_duas; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_duas (id, user_id, dua_id, is_favorite, read_count, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_notification_settings; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_notification_settings (id, user_id, prayer_reminders, community_notifications, system_notifications, push_notifications, email_notifications, reminder_minutes_before, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_preferences; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_preferences (id, user_id, learning_focus, app_notification, filtering, general_setting, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_quran_progress; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_quran_progress (id, user_id, surah_number, ayah_number, is_completed, completed_at) FROM stdin;
\.


--
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_sessions (id, user_id, refresh_token, device_info, ip_address, is_active, expires_at, created_at, updated_at) FROM stdin;
cmk1f7114000213wge0s225f9	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiUEFSRU5UUyIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3Njc2MzMyNDUsImV4cCI6MTc3MjgxNzI0NX0.l40ldn6WkjoagXfPYBdOXXTeSJiGr5jOwmQo5guim6g	\N	::ffff:127.0.0.1	t	2026-01-12 17:14:05.175	2026-01-05 17:14:05.176	2026-01-05 17:14:05.176
cmk1f7i3t000613wgikxuiwq8	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiUEFSRU5UUyIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3Njc2MzMyNjcsImV4cCI6MTc3MjgxNzI2N30.Bva0k9Tw5Zfd7-JozgFqsPwRmXkRZOdsmrCR0-IpqP0	\N	::1	t	2026-01-12 17:14:27.304	2026-01-05 17:14:27.305	2026-01-05 17:14:27.305
cmk7afcby000813wg3b1ofruy	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiQURNSU4iLCJpc1ZlcmlmaWVkIjpmYWxzZSwiaWF0IjoxNzY3OTg4MDMyLCJleHAiOjE3NzMxNzIwMzJ9.qXRD6TB5x7J1IuYB1MBrEz66SOB13xHfx1UgfchvR3E	\N	::1	t	2026-01-16 19:47:12.045	2026-01-09 19:47:12.046	2026-01-09 19:47:12.046
cmk7br1n10001c0cdv5tcunct	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiQURNSU4iLCJpc1ZlcmlmaWVkIjpmYWxzZSwiaWF0IjoxNzY3OTkwMjU3LCJleHAiOjE3NzMxNzQyNTd9.3qtPOUizOJYjE02nxWFctYBpeHmZ_hMAjNJGLfa-FyM	\N	103.16.24.88	t	2026-01-16 20:24:17.676	2026-01-09 20:24:17.678	2026-01-09 20:24:17.678
cmk7btoui0003c0cdmyzu3cps	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiQURNSU4iLCJpc1ZlcmlmaWVkIjpmYWxzZSwiaWF0IjoxNzY3OTkwMzgxLCJleHAiOjE3NzMxNzQzODF9.w6Psw8vuP11L3ycq_bNn6U0mJpLaqdTxLSomkA56Gn4	\N	103.16.24.89	t	2026-01-16 20:26:21.065	2026-01-09 20:26:21.066	2026-01-09 20:26:21.066
cmk8oryl50001xe2sdhy93yol	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiQURNSU4iLCJpc1ZlcmlmaWVkIjpmYWxzZSwiaWF0IjoxNzY4MDcyNjAxLCJleHAiOjE3NzMyNTY2MDF9.nvog6bbXTiT33CcFjT1ctigSoepdWQWfj-tTuv5QzjU	\N	162.158.128.139	t	2026-01-17 19:16:41.56	2026-01-10 19:16:41.562	2026-01-10 19:16:41.562
cmk8os5320003xe2sr1gy4d3w	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiQURNSU4iLCJpc1ZlcmlmaWVkIjpmYWxzZSwiaWF0IjoxNzY4MDcyNjA5LCJleHAiOjE3NzMyNTY2MDl9.fSu9SikgOldWbCB0piRBmQnRkqNQvl7whimleEiWMLw	\N	162.158.128.139	t	2026-01-17 19:16:49.982	2026-01-10 19:16:49.983	2026-01-10 19:16:49.983
cmk8ow6bx0006xe2slns2efdy	cmk8ow6bt0004xe2sl2qlfvmm	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWs4b3c2YnQwMDA0eGUyc2wycWxmdm1tIiwiZW1haWwiOiJJYmFkYWhwcm9hcHBAZ21haWwuY29tIiwicGhvbmUiOiIwMTcxNTExNTE2IiwiZmlyc3ROYW1lIjoiaWJhZGEiLCJsYXN0TmFtZSI6ImFkbWluIiwiYWNjb3VudFR5cGUiOiJQQVJFTlRTIiwiaXNWZXJpZmllZCI6ZmFsc2UsImlhdCI6MTc2ODA3Mjc5OCwiZXhwIjoxNzczMjU2Nzk4fQ.ORtbQSTzaKldwZJCUIKsguojN1BuNZnkc7O2iQuq5Tg	\N	162.158.128.138	t	2026-01-17 19:19:58.22	2026-01-10 19:19:58.221	2026-01-10 19:19:58.221
cmk8oxeab000axe2sn28cxp1e	cmk8ow6bt0004xe2sl2qlfvmm	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWs4b3c2YnQwMDA0eGUyc2wycWxmdm1tIiwiZW1haWwiOiJJYmFkYWhwcm9hcHBAZ21haWwuY29tIiwicGhvbmUiOiIwMTcxNTExNTE2IiwiZmlyc3ROYW1lIjoiaWJhZGEiLCJsYXN0TmFtZSI6ImFkbWluIiwiYWNjb3VudFR5cGUiOiJBRE1JTiIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3NjgwNzI4NTUsImV4cCI6MTc3MzI1Njg1NX0.H49DXMFDd3CEjAk3YgMBQbh5CXa1GQ_5wsHz3E4Ihbo	\N	162.158.128.138	t	2026-01-17 19:20:55.186	2026-01-10 19:20:55.187	2026-01-10 19:20:55.187
cmk931adz001axe2saix8z195	cmk8ow6bt0004xe2sl2qlfvmm	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWs4b3c2YnQwMDA0eGUyc2wycWxmdm1tIiwiZW1haWwiOiJJYmFkYWhwcm9hcHBAZ21haWwuY29tIiwicGhvbmUiOiIwMTcxNTExNTE2IiwiZmlyc3ROYW1lIjoiaWJhZGEiLCJsYXN0TmFtZSI6ImFkbWluIiwiYWNjb3VudFR5cGUiOiJBRE1JTiIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3NjgwOTY1NTEsImV4cCI6MTc3MzI4MDU1MX0.uFFkOFtxs77whjncmLvj9D1n2voY7rlLTPRC4EX3axA	\N	104.22.29.130	t	2026-01-18 01:55:51.383	2026-01-11 01:55:51.384	2026-01-11 01:55:51.384
cmk993rs4001cxe2smt8cngr7	cmk8ow6bt0004xe2sl2qlfvmm	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWs4b3c2YnQwMDA0eGUyc2wycWxmdm1tIiwiZW1haWwiOiJJYmFkYWhwcm9hcHBAZ21haWwuY29tIiwicGhvbmUiOiIwMTcxNTExNTE2IiwiZmlyc3ROYW1lIjoiaWJhZGEiLCJsYXN0TmFtZSI6ImFkbWluIiwiYWNjb3VudFR5cGUiOiJBRE1JTiIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3NjgxMDY3NDQsImV4cCI6MTc3MzI5MDc0NH0.Y7POsggN10nRmktjjxED4Wwd3ngsskigp0C9KERzx5A	\N	104.22.14.228	t	2026-01-18 04:45:44.931	2026-01-11 04:45:44.932	2026-01-11 04:45:44.932
cmkcwl4x1001exe2sc0bxio0i	cmk8ow6bt0004xe2sl2qlfvmm	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWs4b3c2YnQwMDA0eGUyc2wycWxmdm1tIiwiZW1haWwiOiJJYmFkYWhwcm9hcHBAZ21haWwuY29tIiwicGhvbmUiOiIwMTcxNTExNTE2IiwiZmlyc3ROYW1lIjoiaWJhZGEiLCJsYXN0TmFtZSI6ImFkbWluIiwiYWNjb3VudFR5cGUiOiJBRE1JTiIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3NjgzMjc1ODQsImV4cCI6MTc3MzUxMTU4NH0.bspNsn5lExBLWOZTm-m0UqYB20YMHjWMhmadlxaq5G8	\N	104.22.24.32	t	2026-01-20 18:06:24.804	2026-01-13 18:06:24.805	2026-01-13 18:06:24.805
cmkvhp1eq004zxe2sxp4bwdkr	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiQURNSU4iLCJpc1ZlcmlmaWVkIjp0cnVlLCJpYXQiOjE3Njk0NTE0MjksImV4cCI6MTc3NDYzNTQyOX0.OugqjvG5n8ywOSbe0U7MMO73XCfTR3kMrWBaVj21Jrk	"Ibadah/1.0.0 (1) - React Native"	162.158.128.139	t	2026-02-02 18:17:09.986	2026-01-26 18:17:09.987	2026-01-26 18:17:09.987
cmkxqdc5p00015n0x6zz2f3yn	cmk8ow6bt0004xe2sl2qlfvmm	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWs4b3c2YnQwMDA0eGUyc2wycWxmdm1tIiwiZW1haWwiOiJJYmFkYWhwcm9hcHBAZ21haWwuY29tIiwicGhvbmUiOiIwMTcxNTExNTE2IiwiZmlyc3ROYW1lIjoiaWJhZGEiLCJsYXN0TmFtZSI6ImFkbWluIiwiYWNjb3VudFR5cGUiOiJBRE1JTiIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3Njk1ODY5MzIsImV4cCI6MTc3NDc3MDkzMn0.rrnrC3oEIvW2r5UKnu-ndvoDGBFTOybxppiR6YfSuUM	\N	162.158.128.139	t	2026-02-04 07:55:32.941	2026-01-28 07:55:32.942	2026-01-28 07:55:32.942
cmkyl2d8m00035n0xx8ibygkq	cmk8ow6bt0004xe2sl2qlfvmm	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWs4b3c2YnQwMDA0eGUyc2wycWxmdm1tIiwiZW1haWwiOiJJYmFkYWhwcm9hcHBAZ21haWwuY29tIiwicGhvbmUiOiIwMTcxNTExNTE2IiwiZmlyc3ROYW1lIjoiaWJhZGEiLCJsYXN0TmFtZSI6ImFkbWluIiwiYWNjb3VudFR5cGUiOiJBRE1JTiIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3Njk2Mzg0ODksImV4cCI6MTc3NDgyMjQ4OX0.kjtLhZZ_M_F-WmbBG13oFDGU-yFzSW0ImtCai1S89xI	\N	104.23.245.144	t	2026-02-04 22:14:49.216	2026-01-28 22:14:49.219	2026-01-28 22:14:49.219
cmkylgyt200055n0xhkmcbvu9	cmk8ow6bt0004xe2sl2qlfvmm	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWs4b3c2YnQwMDA0eGUyc2wycWxmdm1tIiwiZW1haWwiOiJJYmFkYWhwcm9hcHBAZ21haWwuY29tIiwicGhvbmUiOiIwMTcxNTExNTE2IiwiZmlyc3ROYW1lIjoiaWJhZGEiLCJsYXN0TmFtZSI6ImFkbWluIiwiYWNjb3VudFR5cGUiOiJBRE1JTiIsImlzVmVyaWZpZWQiOmZhbHNlLCJpYXQiOjE3Njk2MzkxNzAsImV4cCI6MTc3NDgyMzE3MH0.kpKTc6zhPZ4uViCbwk-Ua-JXZZq26HSMOV1R8qMxHGI	\N	104.23.245.145	t	2026-02-04 22:26:10.357	2026-01-28 22:26:10.359	2026-01-28 22:26:10.359
cmkzb0xts000d5n0xxkzjlv9j	cmk1f710y000013wge41aqmg4	eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWsxZjcxMHkwMDAwMTN3Z2U0MWFxbWc0IiwiZW1haWwiOiJyYWhtYXQubW9uZG9sMDA3QGdtYWlsLmNvbSIsInBob25lIjoiMDE4NjU1NDY1NTgiLCJmaXJzdE5hbWUiOiJyYWhtYXQiLCJsYXN0TmFtZSI6Im1vbmRvbCIsImFjY291bnRUeXBlIjoiQURNSU4iLCJpc1ZlcmlmaWVkIjp0cnVlLCJpYXQiOjE3Njk2ODIwOTIsImV4cCI6MTc3NDg2NjA5Mn0.n8omkWYRAbMTlfGu9GGwyt1wQQ6NW4lV2_RwrCtBu64	\N	162.158.128.138	t	2026-02-05 10:21:32.604	2026-01-29 10:21:32.607	2026-01-29 10:21:32.607
\.


--
-- Data for Name: user_subscriptions; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.user_subscriptions (id, user_id, plan_id, status, start_date, end_date, auto_renew, payment_method, transaction_id, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.users (id, email, phone, password_hash, account_type, first_name, last_name, date_of_birth, gender, location_city, location_country, timezone, profile_picture, total_points, is_verified, is_active, parent_id, created_at, updated_at) FROM stdin;
cmk8ow6bt0004xe2sl2qlfvmm	Ibadahproapp@gmail.com	0171511516	$2a$12$xmYmBXsyh.F2j8I.ih7Jd.odJX1hyP9sX2aAZscS8uBfCOMWvULAK	ADMIN	ibada	admin	\N	MALE	\N	\N	UTC	\N	0	f	t	\N	2026-01-10 19:19:58.217	2026-01-10 19:20:26.168
cmk1f710y000013wge41aqmg4	rahmat.mondol007@gmail.com	01865546558	$2a$12$vozWtyCa2VtAlOX2b/jjvOgCIGxx8tZ7EzrJZ//sucr/qzV1HjMai	ADMIN	rahmat	mondol	\N	MALE	\N	\N	UTC	https://lh3.googleusercontent.com/a/ACg8ocJIvpxa80nrFxcQOOvsRCUNLFuGhp8542DxH-10RlsYIZqTCG8L=s96-c	0	t	t	\N	2026-01-05 17:14:05.17	2026-01-26 18:17:09.982
\.


--
-- Data for Name: ywtl_comments; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.ywtl_comments (id, video_id, user_id, content, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: ywtl_likes; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.ywtl_likes (id, video_id, user_id, created_at) FROM stdin;
\.


--
-- Data for Name: ywtl_videos; Type: TABLE DATA; Schema: public; Owner: ibadah_user
--

COPY public.ywtl_videos (id, title, description, video_url, thumbnail_url, duration, views_count, likes_count, comments_count, is_active, created_by, created_at, updated_at) FROM stdin;
\.


--
-- Name: amol_categories amol_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_categories
    ADD CONSTRAINT amol_categories_pkey PRIMARY KEY (id);


--
-- Name: amol_duas amol_duas_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_duas
    ADD CONSTRAINT amol_duas_pkey PRIMARY KEY (id);


--
-- Name: amol_groups amol_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_groups
    ADD CONSTRAINT amol_groups_pkey PRIMARY KEY (id);


--
-- Name: amol_juz_selections amol_juz_selections_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_juz_selections
    ADD CONSTRAINT amol_juz_selections_pkey PRIMARY KEY (id);


--
-- Name: amol_quran_selections amol_quran_selections_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_quran_selections
    ADD CONSTRAINT amol_quran_selections_pkey PRIMARY KEY (id);


--
-- Name: amol_sub_categories amol_sub_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_sub_categories
    ADD CONSTRAINT amol_sub_categories_pkey PRIMARY KEY (id);


--
-- Name: amols amols_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amols
    ADD CONSTRAINT amols_pkey PRIMARY KEY (id);


--
-- Name: comment_likes comment_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.comment_likes
    ADD CONSTRAINT comment_likes_pkey PRIMARY KEY (id);


--
-- Name: community_posts community_posts_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.community_posts
    ADD CONSTRAINT community_posts_pkey PRIMARY KEY (id);


--
-- Name: conversations conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_pkey PRIMARY KEY (id);


--
-- Name: daily_prayer_completions daily_prayer_completions_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.daily_prayer_completions
    ADD CONSTRAINT daily_prayer_completions_pkey PRIMARY KEY (id);


--
-- Name: dhikr_logs dhikr_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.dhikr_logs
    ADD CONSTRAINT dhikr_logs_pkey PRIMARY KEY (id);


--
-- Name: dhikrs dhikrs_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.dhikrs
    ADD CONSTRAINT dhikrs_pkey PRIMARY KEY (id);


--
-- Name: duas duas_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.duas
    ADD CONSTRAINT duas_pkey PRIMARY KEY (id);


--
-- Name: feedback feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_pkey PRIMARY KEY (id);


--
-- Name: group_invitations group_invitations_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.group_invitations
    ADD CONSTRAINT group_invitations_pkey PRIMARY KEY (id);


--
-- Name: group_members group_members_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: otp_verifications otp_verifications_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.otp_verifications
    ADD CONSTRAINT otp_verifications_pkey PRIMARY KEY (id);


--
-- Name: payment_transactions payment_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.payment_transactions
    ADD CONSTRAINT payment_transactions_pkey PRIMARY KEY (id);


--
-- Name: post_comments post_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.post_comments
    ADD CONSTRAINT post_comments_pkey PRIMARY KEY (id);


--
-- Name: post_likes post_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_pkey PRIMARY KEY (id);


--
-- Name: prayer_logs prayer_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.prayer_logs
    ADD CONSTRAINT prayer_logs_pkey PRIMARY KEY (id);


--
-- Name: prayer_times prayer_times_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.prayer_times
    ADD CONSTRAINT prayer_times_pkey PRIMARY KEY (id);


--
-- Name: push_notification_tokens push_notification_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.push_notification_tokens
    ADD CONSTRAINT push_notification_tokens_pkey PRIMARY KEY (id);


--
-- Name: qibla_locations qibla_locations_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.qibla_locations
    ADD CONSTRAINT qibla_locations_pkey PRIMARY KEY (id);


--
-- Name: quran_ayahs quran_ayahs_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_ayahs
    ADD CONSTRAINT quran_ayahs_pkey PRIMARY KEY (id);


--
-- Name: quran_group_assignments quran_group_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_group_assignments
    ADD CONSTRAINT quran_group_assignments_pkey PRIMARY KEY (id);


--
-- Name: quran_group_members quran_group_members_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_group_members
    ADD CONSTRAINT quran_group_members_pkey PRIMARY KEY (id);


--
-- Name: quran_groups quran_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_groups
    ADD CONSTRAINT quran_groups_pkey PRIMARY KEY (id);


--
-- Name: quran_juz quran_juz_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_juz
    ADD CONSTRAINT quran_juz_pkey PRIMARY KEY (id);


--
-- Name: quran_surahs quran_surahs_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_surahs
    ADD CONSTRAINT quran_surahs_pkey PRIMARY KEY (id);


--
-- Name: reminder_preferences reminder_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.reminder_preferences
    ADD CONSTRAINT reminder_preferences_pkey PRIMARY KEY (id);


--
-- Name: schedules schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_pkey PRIMARY KEY (id);


--
-- Name: screen_time_settings screen_time_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.screen_time_settings
    ADD CONSTRAINT screen_time_settings_pkey PRIMARY KEY (id);


--
-- Name: subscription_plans subscription_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.subscription_plans
    ADD CONSTRAINT subscription_plans_pkey PRIMARY KEY (id);


--
-- Name: tasbih_lists tasbih_lists_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.tasbih_lists
    ADD CONSTRAINT tasbih_lists_pkey PRIMARY KEY (id);


--
-- Name: tasbih_sessions tasbih_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.tasbih_sessions
    ADD CONSTRAINT tasbih_sessions_pkey PRIMARY KEY (id);


--
-- Name: user_amol_reminders user_amol_reminders_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amol_reminders
    ADD CONSTRAINT user_amol_reminders_pkey PRIMARY KEY (id);


--
-- Name: user_amol_schedules user_amol_schedules_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amol_schedules
    ADD CONSTRAINT user_amol_schedules_pkey PRIMARY KEY (id);


--
-- Name: user_amol_wishlist user_amol_wishlist_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amol_wishlist
    ADD CONSTRAINT user_amol_wishlist_pkey PRIMARY KEY (id);


--
-- Name: user_amols user_amols_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amols
    ADD CONSTRAINT user_amols_pkey PRIMARY KEY (id);


--
-- Name: user_dua_progress user_dua_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_dua_progress
    ADD CONSTRAINT user_dua_progress_pkey PRIMARY KEY (id);


--
-- Name: user_duas user_duas_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_duas
    ADD CONSTRAINT user_duas_pkey PRIMARY KEY (id);


--
-- Name: user_notification_settings user_notification_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_notification_settings
    ADD CONSTRAINT user_notification_settings_pkey PRIMARY KEY (id);


--
-- Name: user_preferences user_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_pkey PRIMARY KEY (id);


--
-- Name: user_quran_progress user_quran_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_quran_progress
    ADD CONSTRAINT user_quran_progress_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: user_subscriptions user_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_subscriptions
    ADD CONSTRAINT user_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: ywtl_comments ywtl_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.ywtl_comments
    ADD CONSTRAINT ywtl_comments_pkey PRIMARY KEY (id);


--
-- Name: ywtl_likes ywtl_likes_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.ywtl_likes
    ADD CONSTRAINT ywtl_likes_pkey PRIMARY KEY (id);


--
-- Name: ywtl_videos ywtl_videos_pkey; Type: CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.ywtl_videos
    ADD CONSTRAINT ywtl_videos_pkey PRIMARY KEY (id);


--
-- Name: amol_categories_name_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX amol_categories_name_key ON public.amol_categories USING btree (name);


--
-- Name: amol_juz_selections_amol_id_juz_number_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX amol_juz_selections_amol_id_juz_number_key ON public.amol_juz_selections USING btree (amol_id, juz_number);


--
-- Name: comment_likes_comment_id_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX comment_likes_comment_id_user_id_key ON public.comment_likes USING btree (comment_id, user_id);


--
-- Name: daily_prayer_completions_user_amol_id_prayer_type_completio_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX daily_prayer_completions_user_amol_id_prayer_type_completio_key ON public.daily_prayer_completions USING btree (user_amol_id, prayer_type, completion_date);


--
-- Name: dhikr_logs_user_id_dhikr_id_date_idx; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE INDEX dhikr_logs_user_id_dhikr_id_date_idx ON public.dhikr_logs USING btree (user_id, dhikr_id, date);


--
-- Name: dhikrs_amol_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX dhikrs_amol_id_key ON public.dhikrs USING btree (amol_id);


--
-- Name: group_invitations_group_id_invitee_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX group_invitations_group_id_invitee_id_key ON public.group_invitations USING btree (group_id, invitee_id);


--
-- Name: group_members_group_id_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX group_members_group_id_user_id_key ON public.group_members USING btree (group_id, user_id);


--
-- Name: payment_transactions_transaction_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX payment_transactions_transaction_id_key ON public.payment_transactions USING btree (transaction_id);


--
-- Name: post_likes_post_id_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX post_likes_post_id_user_id_key ON public.post_likes USING btree (post_id, user_id);


--
-- Name: prayer_logs_user_id_prayer_name_prayer_date_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX prayer_logs_user_id_prayer_name_prayer_date_key ON public.prayer_logs USING btree (user_id, prayer_name, prayer_date);


--
-- Name: prayer_times_user_id_date_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX prayer_times_user_id_date_key ON public.prayer_times USING btree (user_id, date);


--
-- Name: push_notification_tokens_user_id_device_token_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX push_notification_tokens_user_id_device_token_key ON public.push_notification_tokens USING btree (user_id, device_token);


--
-- Name: quran_ayahs_global_number_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX quran_ayahs_global_number_key ON public.quran_ayahs USING btree (global_number);


--
-- Name: quran_ayahs_surah_number_ayah_number_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX quran_ayahs_surah_number_ayah_number_key ON public.quran_ayahs USING btree (surah_number, ayah_number);


--
-- Name: quran_group_assignments_member_id_juz_number_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX quran_group_assignments_member_id_juz_number_key ON public.quran_group_assignments USING btree (member_id, juz_number);


--
-- Name: quran_group_members_group_id_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX quran_group_members_group_id_user_id_key ON public.quran_group_members USING btree (group_id, user_id);


--
-- Name: quran_juz_number_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX quran_juz_number_key ON public.quran_juz USING btree (number);


--
-- Name: quran_surahs_number_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX quran_surahs_number_key ON public.quran_surahs USING btree (number);


--
-- Name: reminder_preferences_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX reminder_preferences_user_id_key ON public.reminder_preferences USING btree (user_id);


--
-- Name: screen_time_settings_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX screen_time_settings_user_id_key ON public.screen_time_settings USING btree (user_id);


--
-- Name: subscription_plans_plan_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX subscription_plans_plan_id_key ON public.subscription_plans USING btree (plan_id);


--
-- Name: user_amol_wishlist_user_id_amol_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX user_amol_wishlist_user_id_amol_id_key ON public.user_amol_wishlist USING btree (user_id, amol_id);


--
-- Name: user_amols_user_id_amol_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX user_amols_user_id_amol_id_key ON public.user_amols USING btree (user_id, amol_id);


--
-- Name: user_dua_progress_user_amol_id_amol_dua_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX user_dua_progress_user_amol_id_amol_dua_id_key ON public.user_dua_progress USING btree (user_amol_id, amol_dua_id);


--
-- Name: user_duas_user_id_dua_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX user_duas_user_id_dua_id_key ON public.user_duas USING btree (user_id, dua_id);


--
-- Name: user_notification_settings_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX user_notification_settings_user_id_key ON public.user_notification_settings USING btree (user_id);


--
-- Name: user_preferences_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX user_preferences_user_id_key ON public.user_preferences USING btree (user_id);


--
-- Name: user_quran_progress_user_id_surah_number_ayah_number_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX user_quran_progress_user_id_surah_number_ayah_number_key ON public.user_quran_progress USING btree (user_id, surah_number, ayah_number);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_phone_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX users_phone_key ON public.users USING btree (phone);


--
-- Name: ywtl_likes_video_id_user_id_key; Type: INDEX; Schema: public; Owner: ibadah_user
--

CREATE UNIQUE INDEX ywtl_likes_video_id_user_id_key ON public.ywtl_likes USING btree (video_id, user_id);


--
-- Name: amol_duas amol_duas_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_duas
    ADD CONSTRAINT amol_duas_amol_id_fkey FOREIGN KEY (amol_id) REFERENCES public.amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: amol_groups amol_groups_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_groups
    ADD CONSTRAINT amol_groups_amol_id_fkey FOREIGN KEY (amol_id) REFERENCES public.amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: amol_groups amol_groups_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_groups
    ADD CONSTRAINT amol_groups_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: amol_juz_selections amol_juz_selections_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_juz_selections
    ADD CONSTRAINT amol_juz_selections_amol_id_fkey FOREIGN KEY (amol_id) REFERENCES public.amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: amol_juz_selections amol_juz_selections_juz_number_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_juz_selections
    ADD CONSTRAINT amol_juz_selections_juz_number_fkey FOREIGN KEY (juz_number) REFERENCES public.quran_juz(number) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: amol_quran_selections amol_quran_selections_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_quran_selections
    ADD CONSTRAINT amol_quran_selections_amol_id_fkey FOREIGN KEY (amol_id) REFERENCES public.amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: amol_quran_selections amol_quran_selections_juz_number_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_quran_selections
    ADD CONSTRAINT amol_quran_selections_juz_number_fkey FOREIGN KEY (juz_number) REFERENCES public.quran_juz(number) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: amol_quran_selections amol_quran_selections_surah_number_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_quran_selections
    ADD CONSTRAINT amol_quran_selections_surah_number_fkey FOREIGN KEY (surah_number) REFERENCES public.quran_surahs(number) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: amol_sub_categories amol_sub_categories_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amol_sub_categories
    ADD CONSTRAINT amol_sub_categories_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.amol_categories(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: amols amols_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amols
    ADD CONSTRAINT amols_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.amol_categories(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: amols amols_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amols
    ADD CONSTRAINT amols_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: amols amols_sub_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.amols
    ADD CONSTRAINT amols_sub_category_id_fkey FOREIGN KEY (sub_category_id) REFERENCES public.amol_sub_categories(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: comment_likes comment_likes_comment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.comment_likes
    ADD CONSTRAINT comment_likes_comment_id_fkey FOREIGN KEY (comment_id) REFERENCES public.post_comments(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: comment_likes comment_likes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.comment_likes
    ADD CONSTRAINT comment_likes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: community_posts community_posts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.community_posts
    ADD CONSTRAINT community_posts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: conversations conversations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.conversations
    ADD CONSTRAINT conversations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: daily_prayer_completions daily_prayer_completions_user_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.daily_prayer_completions
    ADD CONSTRAINT daily_prayer_completions_user_amol_id_fkey FOREIGN KEY (user_amol_id) REFERENCES public.user_amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: dhikr_logs dhikr_logs_dhikr_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.dhikr_logs
    ADD CONSTRAINT dhikr_logs_dhikr_id_fkey FOREIGN KEY (dhikr_id) REFERENCES public.dhikrs(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: dhikr_logs dhikr_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.dhikr_logs
    ADD CONSTRAINT dhikr_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: dhikrs dhikrs_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.dhikrs
    ADD CONSTRAINT dhikrs_amol_id_fkey FOREIGN KEY (amol_id) REFERENCES public.amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: feedback feedback_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_message_id_fkey FOREIGN KEY (message_id) REFERENCES public.messages(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: feedback feedback_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: group_invitations group_invitations_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.group_invitations
    ADD CONSTRAINT group_invitations_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.amol_groups(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: group_invitations group_invitations_invitee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.group_invitations
    ADD CONSTRAINT group_invitations_invitee_id_fkey FOREIGN KEY (invitee_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: group_invitations group_invitations_inviter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.group_invitations
    ADD CONSTRAINT group_invitations_inviter_id_fkey FOREIGN KEY (inviter_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: group_members group_members_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.amol_groups(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: group_members group_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: messages messages_conversation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_conversation_id_fkey FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: messages messages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: otp_verifications otp_verifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.otp_verifications
    ADD CONSTRAINT otp_verifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: payment_transactions payment_transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.payment_transactions
    ADD CONSTRAINT payment_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: post_comments post_comments_parent_comment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.post_comments
    ADD CONSTRAINT post_comments_parent_comment_id_fkey FOREIGN KEY (parent_comment_id) REFERENCES public.post_comments(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: post_comments post_comments_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.post_comments
    ADD CONSTRAINT post_comments_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.community_posts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: post_comments post_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.post_comments
    ADD CONSTRAINT post_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: post_likes post_likes_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.community_posts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: post_likes post_likes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: prayer_logs prayer_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.prayer_logs
    ADD CONSTRAINT prayer_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: prayer_times prayer_times_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.prayer_times
    ADD CONSTRAINT prayer_times_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: push_notification_tokens push_notification_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.push_notification_tokens
    ADD CONSTRAINT push_notification_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: qibla_locations qibla_locations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.qibla_locations
    ADD CONSTRAINT qibla_locations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: quran_ayahs quran_ayahs_juz_number_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_ayahs
    ADD CONSTRAINT quran_ayahs_juz_number_fkey FOREIGN KEY (juz_number) REFERENCES public.quran_juz(number) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: quran_ayahs quran_ayahs_surah_number_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_ayahs
    ADD CONSTRAINT quran_ayahs_surah_number_fkey FOREIGN KEY (surah_number) REFERENCES public.quran_surahs(number) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: quran_group_assignments quran_group_assignments_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_group_assignments
    ADD CONSTRAINT quran_group_assignments_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.quran_group_members(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: quran_group_members quran_group_members_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_group_members
    ADD CONSTRAINT quran_group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.quran_groups(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: quran_group_members quran_group_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_group_members
    ADD CONSTRAINT quran_group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: quran_groups quran_groups_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.quran_groups
    ADD CONSTRAINT quran_groups_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: reminder_preferences reminder_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.reminder_preferences
    ADD CONSTRAINT reminder_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: schedules schedules_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.schedules
    ADD CONSTRAINT schedules_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: screen_time_settings screen_time_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.screen_time_settings
    ADD CONSTRAINT screen_time_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tasbih_lists tasbih_lists_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.tasbih_lists
    ADD CONSTRAINT tasbih_lists_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tasbih_sessions tasbih_sessions_tasbih_list_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.tasbih_sessions
    ADD CONSTRAINT tasbih_sessions_tasbih_list_id_fkey FOREIGN KEY (tasbih_list_id) REFERENCES public.tasbih_lists(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: tasbih_sessions tasbih_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.tasbih_sessions
    ADD CONSTRAINT tasbih_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_amol_reminders user_amol_reminders_user_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amol_reminders
    ADD CONSTRAINT user_amol_reminders_user_amol_id_fkey FOREIGN KEY (user_amol_id) REFERENCES public.user_amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_amol_schedules user_amol_schedules_user_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amol_schedules
    ADD CONSTRAINT user_amol_schedules_user_amol_id_fkey FOREIGN KEY (user_amol_id) REFERENCES public.user_amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_amol_wishlist user_amol_wishlist_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amol_wishlist
    ADD CONSTRAINT user_amol_wishlist_amol_id_fkey FOREIGN KEY (amol_id) REFERENCES public.amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_amol_wishlist user_amol_wishlist_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amol_wishlist
    ADD CONSTRAINT user_amol_wishlist_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_amols user_amols_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amols
    ADD CONSTRAINT user_amols_amol_id_fkey FOREIGN KEY (amol_id) REFERENCES public.amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_amols user_amols_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_amols
    ADD CONSTRAINT user_amols_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_dua_progress user_dua_progress_amol_dua_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_dua_progress
    ADD CONSTRAINT user_dua_progress_amol_dua_id_fkey FOREIGN KEY (amol_dua_id) REFERENCES public.amol_duas(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_dua_progress user_dua_progress_user_amol_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_dua_progress
    ADD CONSTRAINT user_dua_progress_user_amol_id_fkey FOREIGN KEY (user_amol_id) REFERENCES public.user_amols(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_duas user_duas_dua_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_duas
    ADD CONSTRAINT user_duas_dua_id_fkey FOREIGN KEY (dua_id) REFERENCES public.duas(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_duas user_duas_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_duas
    ADD CONSTRAINT user_duas_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_notification_settings user_notification_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_notification_settings
    ADD CONSTRAINT user_notification_settings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_preferences user_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_quran_progress user_quran_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_quran_progress
    ADD CONSTRAINT user_quran_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_sessions user_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_subscriptions user_subscriptions_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_subscriptions
    ADD CONSTRAINT user_subscriptions_plan_id_fkey FOREIGN KEY (plan_id) REFERENCES public.subscription_plans(plan_id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_subscriptions user_subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.user_subscriptions
    ADD CONSTRAINT user_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: users users_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: ywtl_comments ywtl_comments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.ywtl_comments
    ADD CONSTRAINT ywtl_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ywtl_comments ywtl_comments_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.ywtl_comments
    ADD CONSTRAINT ywtl_comments_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.ywtl_videos(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ywtl_likes ywtl_likes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.ywtl_likes
    ADD CONSTRAINT ywtl_likes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ywtl_likes ywtl_likes_video_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.ywtl_likes
    ADD CONSTRAINT ywtl_likes_video_id_fkey FOREIGN KEY (video_id) REFERENCES public.ywtl_videos(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ywtl_videos ywtl_videos_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: ibadah_user
--

ALTER TABLE ONLY public.ywtl_videos
    ADD CONSTRAINT ywtl_videos_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO PUBLIC;
GRANT ALL ON SCHEMA public TO ibadah_user;


--
-- PostgreSQL database dump complete
--

\unrestrict UAhEmRcHVZAxv4elWC1ccqMhfGk3xVhJVYIBi699s9zpyDCY4WHoBwNzW6gdb5b

