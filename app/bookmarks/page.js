import { auth } from '../../auth';
import { redirect } from 'next/navigation';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import BookmarksClient from '../components/BookmarksClient';

async function getUser() {
  const session = await auth();
  if (!session) {
    redirect("/");
  }
  
  await dbConnect();
  const user = await User.findById(session.user.id).select('-password').lean();
  
  if (!user) {
    redirect("/");
  }
  
  return user;
}

export default async function BookmarksPage() {
  const user = await getUser();
  
  // For bookmarks, we'll start with empty array since they're stored in localStorage
  // The client component will handle loading from localStorage
  const initialBookmarks = [];

  return <BookmarksClient initialBookmarks={initialBookmarks} />;
}