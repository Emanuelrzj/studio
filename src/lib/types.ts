
import { z } from 'zod';

export const defaultCategories = ["Fútbol", "Fórmula 1", "Básquet", "Peleas"] as const;
export type Category = string;

export const CameraSchema = z.object({
  name: z.string().min(1, { message: 'El nombre de la cámara es requerido.' }),
  url: z.string().url({ message: 'La URL de la cámara debe ser válida.' }),
});
export type Camera = z.infer<typeof CameraSchema>;

export const StatisticSchema = z.object({
  name: z.string(),
  value: z.string(),
});
export type Statistic = z.infer<typeof StatisticSchema>;

export const TeamStatsSchema = z.object({
    name: z.string(),
    logo: z.string().optional(),
    stats: z.array(StatisticSchema),
});
export type TeamStats = z.infer<typeof TeamStatsSchema>;

export const SportEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  thumbnailUrl: z.string(),
  videoUrl: z.string().optional(),
  dateTime: z.string(),
  endDateTime: z.string().optional().nullable(),
  category: z.string(),
  score: z.string().optional(),
  isMulticam: z.boolean().optional(),
  isPrivate: z.boolean().default(false).optional(),
  cameras: z.array(CameraSchema).optional(),
  teamStats: z.array(TeamStatsSchema).optional(),
  source: z.enum(['api', 'manual']).optional(),
  thumbnailZoom: z.number().optional().nullable(),
  thumbnailPositionX: z.number().optional().nullable(),
  thumbnailPositionY: z.number().optional().nullable(),
});
export interface SportEvent extends z.infer<typeof SportEventSchema> {}


// AI Image Generation Types
export const GenerateImageInputSchema = z.object({
  prompt: z.string().describe('A text prompt to generate an image from.'),
});
export type GenerateImageInput = z.infer<typeof GenerateImageInputSchema>;

export const GenerateImageOutputSchema = z.object({
  imageUrl: z.string().describe('The data URI of the generated image.'),
});
export type GenerateImageOutput = z.infer<typeof GenerateImageOutputSchema>;

// Ad Types
export const AdSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  imageUrl: z.string(),
  linkUrl: z.string().url(),
  objectFit: z.enum(['cover', 'contain', 'fill', 'none', 'scale-down']).default('cover').optional(),
});
export interface Ad extends z.infer<typeof AdSchema> {}

// AI Team Analysis Types
export const GenerateTeamAnalysisInputSchema = z.object({
  teamName: z.string().describe('The name of the sports team, e.g., "Real Madrid".'),
});
export type GenerateTeamAnalysisInput = z.infer<typeof GenerateTeamAnalysisInputSchema>;

export const GenerateTeamAnalysisOutputSchema = z.object({
  analysis: z.string().describe('A compelling analysis of the team, formatted in Markdown.'),
});
export type GenerateTeamAnalysisOutput = z.infer<typeof GenerateTeamAnalysisOutputSchema>;

// AI Post-Match Summary Types
export const PostMatchSummaryInputSchema = z.object({
  title: z.string().describe('The title of the sports event, e.g., "Real Madrid vs. Barcelona".'),
  description: z.string().describe('A short description of the event status, e.g., "Final".'),
  score: z.string().describe('The final score of the match, e.g., "3 - 2".'),
  teamStats: z.array(TeamStatsSchema).optional().describe('Detailed team statistics from the match.'),
});
export type PostMatchSummaryInput = z.infer<typeof PostMatchSummaryInputSchema>;

export const PostMatchSummaryOutputSchema = z.object({
  summary: z.string().describe('A compelling post-match summary formatted in Markdown, detailing key moments and the result.'),
});
export type PostMatchSummaryOutput = z.infer<typeof PostMatchSummaryOutputSchema>;

export const usernameSchema = z.string()
  .min(3, 'El nombre de usuario debe tener al menos 3 caracteres.')
  .max(20, 'El nombre de usuario no puede superar los 20 caracteres.')
  .regex(/^[a-zA-Z0-9_]+$/, 'Solo se permiten letras, números y guiones bajos.');
  
export const RoleSchema = z.enum(['admin', 'mod', 'vip', 'user']);
export type Role = z.infer<typeof RoleSchema>;
  
// User Profile stored in Firestore
export const UserDbProfileSchema = z.object({
  uid: z.string(),
  displayName: z.string().nullable(), // From Firebase Auth, can be a fallback
  username: usernameSchema,
  email: z.string().email().nullable(),
  photoURL: z.string().nullable(),
  coverPhotoURL: z.string().url().nullable().optional(),
  bio: z.string().max(160, 'La biografía no puede superar los 160 caracteres.').optional().nullable(),
  role: RoleSchema.default('user').optional(),
  favoriteForumSlugs: z.array(z.string()).optional(),
  usernameLastChanged: z.string().nullable().optional(), // ISO date string
  following: z.array(z.string()).optional(),
  followers: z.array(z.string()).optional(),
  isBanned: z.boolean().optional(),
  notificationPreferences: z.object({
    likes: z.boolean().default(true),
    reposts: z.boolean().default(true),
    follows: z.boolean().default(true),
    mentions: z.boolean().default(true),
  }).optional(),
  // Admin dashboard stats
  threadCount: z.number().optional(),
  reportsMadeCount: z.number().optional(),
  reportsReceivedCount: z.number().optional(),
  lastActivity: z.string().nullable().optional(),
});
export type UserDbProfile = z.infer<typeof UserDbProfileSchema>;

// Forum Types
const PostAuthorSchema = z.object({
  uid: z.string(),
  username: z.string(),
  image: z.string().optional(),
  role: RoleSchema.optional(),
});

const MentionSchema = z.object({
    uid: z.string(),
    username: z.string(),
});
export type Mention = z.infer<typeof MentionSchema>;


export const ForumPostSchema = z.object({
  id: z.string(),
  content: z.string(),
  author: PostAuthorSchema,
  createdAt: z.string(),
  threadId: z.string(),
  forumSlug: z.string(),
  parentId: z.string().nullable().optional(),
  mentions: z.array(MentionSchema).optional(),
  likes: z.array(z.string()).default([]),
  dislikes: z.array(z.string()).default([]),
  repostedBy: z.array(z.string()).default([]),
});
export interface ForumPost extends z.infer<typeof ForumPostSchema> {
  replies?: ForumPost[];
}

// Poll Types
export const PollOptionSchema = z.object({
  text: z.string().min(1, 'La opción no puede estar vacía.').max(100, 'La opción no puede tener más de 100 caracteres.'),
  votes: z.number().default(0),
});
export type PollOption = z.infer<typeof PollOptionSchema>;

export const PollSchema = z.object({
  question: z.string().min(1, 'La pregunta de la encuesta no puede estar vacía.').max(200, 'La pregunta no puede tener más de 200 caracteres.'),
  options: z.array(PollOptionSchema).min(2, 'La encuesta debe tener al menos 2 opciones.').max(10, 'La encuesta no puede tener más de 10 opciones.'),
  votedBy: z.array(z.string()).default([]), // Array of user UIDs who have voted
});
export type Poll = z.infer<typeof PollSchema>;


export const ForumThreadSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  author: PostAuthorSchema,
  createdAt: z.string(),
  forumSlug: z.string(),
  postCount: z.number().default(0),
  lastActivity: z.string(),
  imageUrl: z.string().url({ message: "Por favor, introduce una URL de imagen válida." }).optional().or(z.literal('')),
  likes: z.array(z.string()).default([]),
  dislikes: z.array(z.string()).default([]),
  repostedBy: z.array(z.string()).default([]),
  replyAuthors: z.array(z.string()).optional(), // Keep track of who has replied
  mentions: z.array(MentionSchema).optional(),
  poll: PollSchema.optional().nullable(),
  isPinned: z.boolean().optional(),
});
export type ForumThread = z.infer<typeof ForumThreadSchema>;

// Notification Types
export const NotificationSchema = z.object({
  id: z.string(),
  recipientId: z.string(),
  type: z.enum(['like', 'repost', 'follow', 'event_reminder', 'mention']),
  read: z.boolean(),
  createdAt: z.string(), // ISO string
  href: z.string(),
  // Social notifs
  actorId: z.string().optional(),
  actorUsername: z.string().optional(),
  threadId: z.string().optional(),
  threadContentPreview: z.string().optional(),
  // Event notifs
  eventId: z.string().optional(),
  eventTitle: z.string().optional(),
});
export type Notification = z.infer<typeof NotificationSchema>;

// Report Types
export const ReportSchema = z.object({
    id: z.string(),
    threadId: z.string(),
    threadContentPreview: z.string(),
    threadAuthorId: z.string(),
    threadAuthorUsername: z.string(),
    threadForumSlug: z.string(),
    reporterId: z.string(),
    reporterUsername: z.string(),
    reason: z.string(),
    status: z.enum(['pending', 'resolved', 'dismissed']),
    createdAt: z.string(), // ISO string
});
export type Report = z.infer<typeof ReportSchema>;

// Suggestion Types
export const SuggestionSchema = z.object({
    id: z.string(),
    content: z.string(),
    userId: z.string().optional(),
    username: z.string().optional(),
    createdAt: z.string(), // ISO string
});
export type Suggestion = z.infer<typeof SuggestionSchema>;


// Messaging Types
export const MessageSchema = z.object({
  id: z.string(),
  senderId: z.string(),
  content: z.string(),
  createdAt: z.string(), // ISO string
  readBy: z.array(z.string()).default([]),
});
export type Message = z.infer<typeof MessageSchema>;

export const LastMessageSchema = z.object({
    content: z.string(),
    senderId: z.string(),
    createdAt: z.string(), // ISO string
});
export type LastMessage = z.infer<typeof LastMessageSchema>;

export const ConversationSchema = z.object({
    id: z.string(),
    participantIds: z.array(z.string()),
    participants: z.array(UserDbProfileSchema).optional(), // populated client-side
    isGroup: z.boolean().default(false),
    groupName: z.string().nullable().optional(),
    groupAvatar: z.string().url().nullable().optional(),
    groupCreatorId: z.string().nullable().optional(),
    lastMessage: LastMessageSchema.nullable().optional(),
    createdAt: z.string(), // ISO string
    lastActivity: z.string(), // ISO string
    unreadCount: z.number().optional(), // populated client-side
});
export type Conversation = z.infer<typeof ConversationSchema>;

// Community Event Types
export const CommunityEventSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  url: z.string().url(),
  twitchChannel: z.string().optional().nullable(),
  isPrivate: z.boolean().default(false),
  password: z.string().optional().nullable(),
  author: z.object({
    uid: z.string(),
    username: z.string(),
  }),
  createdAt: z.string(), // ISO string
  // New fields for synchronized playback
  playbackStatus: z.enum(['playing', 'paused']).default('paused'),
  currentTime: z.number().default(0),
  lastUpdateTimestamp: z.string(), // ISO string to force updates
});
export type CommunityEvent = z.infer<typeof CommunityEventSchema>;

// Announcement Types
export const AnnouncementSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'El título es requerido.'),
  message: z.string().min(1, 'El mensaje es requerido.'),
  type: z.enum(['info', 'warning', 'success', 'destructive']).default('info'),
  isActive: z.boolean().default(true),
  createdAt: z.string(), // ISO string
});
export type Announcement = z.infer<typeof AnnouncementSchema>;
