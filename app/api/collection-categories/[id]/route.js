import { NextResponse } from 'next/server';
import { auth } from '../../../../auth';
import connectDB from '@/lib/mongodb';
import CollectionCategory from '@/models/CollectionCategory';
import { withTenantContext } from '@/lib/tenantContext';

const DEFAULT_TENANT_ID = process.env.DEFAULT_TENANT_ID || 'default';

const successResponse = (body, status = 200) =>
  NextResponse.json({ success: true, ...body }, { status });

const errorResponse = (message, status = 500, extra = {}) =>
  NextResponse.json({ success: false, error: message, ...extra }, { status });

// PUT - Update category
export const PUT = withTenantContext(async function (request, { params }) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401);
    }

    await connectDB();
    const { id } = params;
    const body = await request.json();
    const tenantContext = request.tenantContext || null;
    const tenantId = tenantContext?.tenantId ?? session.user.tenantId ?? DEFAULT_TENANT_ID;

    // Find the category
    const category = await CollectionCategory.findOne({
      _id: id,
      tenantId,
      owner: session.user.id,
      status: 'active'
    });

    if (!category) {
      return errorResponse('Category not found', 404);
    }

    // Validation for name if provided
    if (body.name !== undefined) {
      if (!body.name || body.name.trim().length < 3 || body.name.trim().length > 50) {
        return errorResponse('Category name must be between 3 and 50 characters', 400);
      }

      // Check if new name conflicts with existing category
      const existingCategory = await CollectionCategory.findOne({
        _id: { $ne: id },
        tenantId,
        owner: session.user.id,
        name: new RegExp(`^${body.name.trim()}$`, 'i'),
        status: 'active'
      });

      if (existingCategory) {
        return errorResponse('A category with this name already exists', 409);
      }
    }

    // Update category
    const updateData = {};
    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.description !== undefined) updateData.description = body.description?.trim() || '';
    if (body.color !== undefined) updateData.color = body.color;
    if (body.icon !== undefined) updateData.icon = body.icon;
    if (body.order !== undefined) updateData.order = body.order;

    const updatedCategory = await CollectionCategory.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).populate('collections', 'name description color icon articlesCount');

    return successResponse({ data: updatedCategory });
  } catch (error) {
    console.error('Error updating category:', error);
    return errorResponse('Internal server error', 500);
  }
});

// DELETE - Archive category (soft delete)
export const DELETE = withTenantContext(async function (request, { params }) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401);
    }

    await connectDB();
    const { id } = params;
    const tenantContext = request.tenantContext || null;
    const tenantId = tenantContext?.tenantId ?? session.user.tenantId ?? DEFAULT_TENANT_ID;

    // Find the category
    const category = await CollectionCategory.findOne({
      _id: id,
      tenantId,
      owner: session.user.id,
      status: 'active'
    });

    if (!category) {
      return errorResponse('Category not found', 404);
    }

    // Archive the category
    await CollectionCategory.findByIdAndUpdate(id, { status: 'archived' });

    return successResponse({ message: 'Category archived successfully' });
  } catch (error) {
    console.error('Error archiving category:', error);
    return errorResponse('Internal server error', 500);
  }
});
