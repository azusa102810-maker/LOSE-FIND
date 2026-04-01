export type UserRole = 'user' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  studentId: string;
  phone: string;
  role: UserRole;
  grade?: string;
  college?: string;
  major?: string;
  avatarUrl?: string;
  createdAt: string;
  disabled?: boolean;
}

export type ItemType = 'lost' | 'found';
export type ItemStatus = 'pending' | 'published' | 'resolved' | 'rejected';

export interface Item {
  id: string;
  title: string;
  description: string;
  type: ItemType;
  category: string;
  location: string;
  time: string;
  imageUrl?: string;
  status: ItemStatus;
  rejectionReason?: string;
  publisherId: string;
  publisherName: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  itemId: string;
  userId: string;
  userName: string;
  content: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  expiresAt?: string;
  adminId: string;
}

export interface Favorite {
  id: string;
  userId: string;
  itemId: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  parentId?: string; // For multi-level support
  createdAt: string;
}
