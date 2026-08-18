import {
  HelpCircle,
  Lightbulb,
  User,
  CalendarClock,
  MapPin,
  BookOpen,
  Clapperboard,
  Newspaper,
  PlayCircle,
  Sparkles,
  FlaskConical,
  Building2,
  Shapes,
  type LucideIcon,
} from "lucide-react";
import type { NodeType } from "@/types/graph";

export interface NodeTypeConfig {
  label: string;
  icon: LucideIcon;
  color: string; // hex, used for accents/glow
  dot: string; // tailwind bg class for small indicators
}

export const NODE_TYPE_CONFIG: Record<NodeType, NodeTypeConfig> = {
  question: { label: "Question", icon: HelpCircle, color: "#d9a466", dot: "bg-ember-400" },
  concept: { label: "Concept", icon: Lightbulb, color: "#8fabc7", dot: "bg-signal-400" },
  person: { label: "Person", icon: User, color: "#b9707d", dot: "bg-rose-500" },
  event: { label: "Event", icon: CalendarClock, color: "#c98a4b", dot: "bg-ember-500" },
  place: { label: "Place", icon: MapPin, color: "#7c9a7e", dot: "bg-moss-500" },
  book: { label: "Book", icon: BookOpen, color: "#a7aebc", dot: "bg-mist-300" },
  film: { label: "Film", icon: Clapperboard, color: "#b9707d", dot: "bg-rose-500" },
  article: { label: "Article", icon: Newspaper, color: "#8fabc7", dot: "bg-signal-400" },
  video: { label: "Video", icon: PlayCircle, color: "#c98a4b", dot: "bg-ember-500" },
  discovery: { label: "Discovery", icon: Sparkles, color: "#d9a466", dot: "bg-ember-400" },
  theory: { label: "Theory", icon: FlaskConical, color: "#7c9a7e", dot: "bg-moss-500" },
  organization: { label: "Organization", icon: Building2, color: "#8fabc7", dot: "bg-signal-400" },
  custom: { label: "Custom", icon: Shapes, color: "#a7aebc", dot: "bg-mist-300" },
};

export const NODE_TYPE_LIST = Object.entries(NODE_TYPE_CONFIG) as [NodeType, NodeTypeConfig][];
