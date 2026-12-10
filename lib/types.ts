export type Category = "limpieza" | "cocina" | "orden" | "basura" | "compras" | "otro";
export type Status = "pending" | "done" | "late" | "missed" | "rejected";
export type ReactionKind = "clap" | "fire" | "heart" | "reject";

export type Profile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  looking_for_roommate: boolean;
  score: number | null;
  passport_slug: string;
  passport_public: boolean;
};

export type Member = Pick<Profile, "id" | "full_name" | "avatar_url" | "score" | "passport_slug">;

export type Household = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
};

export type Chore = {
  id: string;
  household_id: string;
  title: string;
  category: Category;
  interval_days: number;
  weight: number;
  rotation: string[];
  active: boolean;
};

export type Instance = {
  id: string;
  chore_id: string;
  household_id: string;
  assignee_id: string;
  due_at: string;
  status: Status;
  completed_at: string | null;
  photo_path: string | null;
  chores: Pick<Chore, "title" | "category" | "weight" | "interval_days">;
};

export type WallItem = {
  instance_id: string;
  household_id: string;
  status: Status;
  due_at: string;
  completed_at: string;
  photo_path: string;
  title: string;
  category: Category;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  claps: number;
  fires: number;
  hearts: number;
  rejects: number;
};

export type Passport = {
  id: string;
  name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  looking_for_roommate: boolean;
  score: number | null;
  is_new: boolean;
  tasks_total: number;
  on_time: number;
  late: number;
  failed: number;
  on_time_pct: number | null;
  streak: number;
  member_since: string | null;
  badges: { id: string; label: string }[];
};

export type RouletteResult = {
  chore_id: string;
  title: string;
  category: Category;
  assignee_id: string;
  assignee_name: string;
};
