import { NextResponse } from 'next/server';
import { auth } from '../../../auth';
import connectDB from '@/lib/mongodb';
import CollectionCategory from '@/models/CollectionCategory';
import { withTenantContext } from '@/lib/tenantContext';

const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID || 'default';

const successResponse = (body, status = 200) =>
  NextResponse.json({ success: true, ...body }, { status });

const errorResponse = (message, status = 500, extra = {}) =>
  NextResponse.json({ success: false, error: message, ...extra }, { status });

// GET - Get all categories for user
export const GET = withTenantContext(async function (request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401);
    }

    await connectDB();
    const tenantContext = request.tenantContext || null;
    const tenantId = tenantContext?.tenantId ?? session.user.tenantId ?? DEFAULT_TENANT_ID;

    const categories = await CollectionCategory.find({
      tenantId,
      owner: session.user.id,
      status: 'active'
    })
    .populate('collections', 'name description color icon articlesCount')
    .sort({ order: 1, createdAt: 1 })
    .lean();

    return successResponse({ data: categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return errorResponse('Internal server error', 500);
  }
});

// POST - Create new category
export const POST = withTenantContext(async function (request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401);
    }

    await connectDB();
    const body = await request.json();
    const tenantContext = request.tenantContext || null;
    const tenantId = tenantContext?.tenantId ?? session.user.tenantId ?? DEFAULT_TENANT_ID;

    // Validation
    if (!body.name || body.name.trim().length < 3 || body.name.trim().length > 50) {
      return errorResponse('Category name must be between 3 and 50 characters', 400);
    }

    // Check if category name already exists for this user
    const existingCategory = await CollectionCategory.findOne({
      tenantId,
      owner: session.user.id,
      name: new RegExp(`^${body.name.trim()}$`, 'i'),
      status: 'active'
    });

    if (existingCategory) {
      return errorResponse('A category with this name already exists', 409);
    }

    const category = await CollectionCategory.create({
      name: body.name.trim(),
      description: body.description?.trim() || '',
      color: body.color || '#3b82f6',
      icon: body.icon || '📁',
      owner: session.user.id,
      tenantId,
      collections: [],
      order: body.order || 0,
    });

    return successResponse({ data: category }, 201);
  } catch (error) {
    console.error('Error creating category:', error);
    return errorResponse('Internal server error', 500);
  }
});
