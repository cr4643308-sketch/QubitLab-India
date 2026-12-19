import type React from 'react';
import {
  BarChart3,
  Blocks,
  BookOpen,
  Braces,
  Cloud,
  Database,
  FileCode2,
  GitBranch,
  GraduationCap,
  Layers,
  LayoutTemplate,
  ShieldCheck,
  Sparkles,
  Terminal,
  Webhook,
} from 'lucide-react';

export type CategoryLucideIcon = React.ComponentType<{
  className?: string;
  strokeWidth?: number;
}>;

export const CATEGORY_ICONS: Record<string, CategoryLucideIcon> = {
  'dsa-coding-interview-vault': Braces,
  'website-templates-bundle': LayoutTemplate,
  'cybersecurity-ethical-hacking': ShieldCheck,
  'college-projects-viva-packs': GraduationCap,
  'full-stack-ui-kits': Layers,
  'sql-database-mastery': Database,
  'data-analytics-starter-kits': BarChart3,
  'ai-prompt-packs-for-coders': Sparkles,
  'linux-termux-mastery': Terminal,
  'python-automation-scripts': FileCode2,
  'git-github-free-hosting': GitBranch,
  'no-code-saas-blueprints': Blocks,
  'cloud-computing-interview-prep': Cloud,
  'multi-language-syntax-cheat-books': BookOpen,
  'free-apis-real-world-projects': Webhook,
};
