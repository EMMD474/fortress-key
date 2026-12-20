import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prismaConnect';
import { getSessionUserId } from '@/lib/server/session';

// Categories need a signed-in user. GET returns the system defaults plus the
// caller's own categories, never anyone else's. POST creates a category owned
// by the caller.
//
// Category names are still plaintext and still unique across all users (a
// schema constraint). Phase 1 of the plan moves them inside each item's
// ciphertext; until then, don't put anything sensitive in a category name.

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(50),
});

// GET /api/category
export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const categories = await prisma.category.findMany({
      where: { OR: [{ userId: null, isDefault: true }, { userId }] },
      select: { id: true, name: true, isDefault: true },
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    });
    return NextResponse.json(categories);
  } catch (error) {
    console.error('Failed to fetch categories:', error);
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
  }
}

// POST /api/category
export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = createCategorySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
  }

  try {
    const newCategory = await prisma.category.create({
      data: { name: parsed.data.name, userId, isDefault: false },
      select: { id: true, name: true, isDefault: true },
    });
    return NextResponse.json(newCategory, { status: 201 });
  } catch (error) {
    console.error('Failed to create category:', error);
    return NextResponse.json({ error: 'Failed to create category' }, { status: 400 });
  }
}
