"use server";

import { z } from 'zod';
import { toggleFollow, getUserProfile } from '@/lib/users';
import { revalidatePath } from 'next/cache';
import type { UserDbProfile } from '@/lib/types';

const toggleFollowSchema = z.object({
  currentUserId: z.string(),
  targetUserId: z.string(),
  actorUsername: z.string(),
  currentPath: z.string(),
});

export async function toggleFollowAction(formData: FormData) {
  const data = Object.fromEntries(formData.entries());
  const result = toggleFollowSchema.safeParse(data);

  if (!result.success) {
    return { success: false, error: 'Invalid input' };
  }

  const { currentUserId, targetUserId, actorUsername, currentPath } = result.data;
  const followResult = await toggleFollow(currentUserId, targetUserId, actorUsername);

  if (followResult.success) {
    revalidatePath(currentPath);
    const updatedProfile = await getUserProfile(currentUserId);
    return { success: true, profile: updatedProfile };
  }

  return { success: false, error: followResult.error };
}
