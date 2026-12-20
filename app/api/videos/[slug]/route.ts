import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getActiveChildIdForUser, getCurrentUserFromSession } from '@/lib/auth';
import { buildVideoPolicyClauses, getActiveChildPolicy } from '@/lib/child-policy';
import { getDemoLongVideoBySlug } from '@/lib/demo-videos';
import { getLocaleFromCookie, translate } from '@/lib/i18n/server';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const locale = await getLocaleFromCookie();
  const { slug } = await params;
  const user = await getCurrentUserFromSession();
  const policy = user ? await getActiveChildPolicy(user.id) : null;
  const policyClauses = buildVideoPolicyClauses(policy);

  const video = await prisma.video.findFirst({
    where: {
      AND: [{ slug, isPublished: true }, ...policyClauses]
    },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      category: true,
      language: true,
      ageGroup: true,
      thumbnailUrl: true,
      videoUrl: true,
      durationSec: true,
      viewsCount: true,
      contentType: true
    }
  });

  if (!video) {
    const demoVideo = getDemoLongVideoBySlug(slug, locale, policy);
    if (demoVideo) {
      return NextResponse.json({ ...demoVideo, isFavorite: false });
    }

    return NextResponse.json({ error: translate(locale, 'common.videoNotFound') }, { status: 404 });
  }

  if (!user) {
    return NextResponse.json({ ...video, isFavorite: false });
  }
  const activeChildId = await getActiveChildIdForUser(user.id);
  if (!activeChildId) {
    return NextResponse.json({ ...video, isFavorite: false });
  }

  const favorite = await prisma.favorite.findUnique({
    where: {
      userId_childId_videoId: {
        userId: user.id,
        childId: activeChildId,
        videoId: video.id
      }
    }
  });

  return NextResponse.json({ ...video, isFavorite: Boolean(favorite) });
}
