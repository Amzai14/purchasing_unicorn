import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { dbConnect } from '@/lib/mongodb';
import { Notification } from '@/models/Notification';
import { auth } from '../../../auth';
import { withTenantContext } from '@/lib/tenantContext';

// Force dynamic rendering for this route
export const dynamic = 'force-dynamic';

/**
 * API Route pour les notifications
 * GET /api/notifications - Récupérer les notifications de l'utilisateur
 * PUT /api/notifications - Marquer les notifications comme lues
 */

export const GET = withTenantContext(async function(request) {
  try {
    // Verify authentication using NextAuth
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { tenantContext } = request;
    const userId = session.user.id;
    console.log('[API notifications] Fetching notifications for user:', userId);
    
    await dbConnect();
    
    const startTime = Date.now();
    
    // Get user's notifications with tenant filtering, sorted by creation date (newest first)
    // Use read concern 'primary' to ensure we read from primary replica and avoid stale data
    const notifications = await Notification.find({ 
      user: userId,
      tenantId: tenantContext.tenantId 
    })
      .sort({ createdAt: -1 })
      .limit(50) // Limit to 50 most recent notifications
      .lean()
      .read('primary'); // Ensure fresh data from primary replica
    
    // Count unread notifications with tenant filtering
    const unreadCount = await Notification.countDocuments({ 
      user: userId, 
      tenantId: tenantContext.tenantId,
      read: { $ne: true } 
    }).read('primary');
    
    const queryTime = Date.now() - startTime;
    
    console.log('[API notifications] Found notifications:', {
      total: notifications.length,
      unread: unreadCount,
      queryTime: `${queryTime}ms`,
      notificationIds: notifications.map(n => ({ id: n._id, read: n.read, title: n.content?.title?.substring(0, 30) }))
    });
    
    return NextResponse.json({
      success: true,
      notifications,
      unreadCount
    }, { status: 200, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate', 'Pragma': 'no-cache' } });
    
  } catch (error) {
    console.error('[API notifications] Error in GET:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
});

export const PUT = withTenantContext(async function(request) {
  try {
    // Verify authentication using NextAuth
    const session = await auth();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { tenantContext } = request;
    const userId = session.user.id;
    const body = await request.json();
    const { notificationIds, markAllAsRead } = body;
    
    console.log('[API notifications] Mark as read request:', {
      userId,
      notificationIds: notificationIds?.map(id => id.toString()),
      markAllAsRead
    });
    
    await dbConnect();
    
    let result;
    let updatedNotifications = [];
    
    if (markAllAsRead) {
      // Mark all notifications as read with tenant filtering
      result = await Notification.updateMany(
        { user: userId, tenantId: tenantContext.tenantId, read: { $ne: true } },
        { read: true, readAt: new Date() }
      );
      console.log('[API notifications] Marked all as read:', result.modifiedCount);
      
      // Fetch updated notifications to return fresh data
      updatedNotifications = await Notification.find({ 
        user: userId, 
        tenantId: tenantContext.tenantId 
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
        .read('primary');
        
    } else if (notificationIds && Array.isArray(notificationIds)) {
      // Mark specific notifications as read
      const objectIds = notificationIds.map(id => {
        try {
          return new mongoose.Types.ObjectId(id);
        } catch (error) {
          console.error('[API notifications] Invalid ObjectId:', id);
          return null;
        }
      }).filter(id => id !== null);
      
      if (objectIds.length === 0) {
        return NextResponse.json(
          { success: false, error: 'IDs de notifications invalides' },
          { status: 400 }
        );
      }
      
      // Validate that all notification IDs belong to the requesting user and tenant
      const existingNotifications = await Notification.find({
        _id: { $in: objectIds },
        user: userId,
        tenantId: tenantContext.tenantId
      }).select('_id');
      
      if (existingNotifications.length !== objectIds.length) {
        console.warn('[API notifications] Some notification IDs do not belong to user:', {
          requested: objectIds.length,
          found: existingNotifications.length
        });
      }
      
      result = await Notification.updateMany(
        { 
          _id: { $in: objectIds },
          user: userId,
          tenantId: tenantContext.tenantId
        },
        { read: true, readAt: new Date() }
      );
      console.log('[API notifications] Marked specific as read:', {
        modifiedCount: result.modifiedCount,
        requestedIds: objectIds.map(id => id.toString())
      });
      
      // Fetch updated notifications to return fresh data
      updatedNotifications = await Notification.find({ 
        user: userId, 
        tenantId: tenantContext.tenantId 
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean()
        .read('primary');
        
    } else {
      return NextResponse.json(
        { success: false, error: 'Paramètres invalides' },
        { status: 400 }
      );
    }
    
    // Log the updated notifications to verify the write succeeded
    console.log('[API notifications] Updated notifications:', updatedNotifications.map(n => ({
      id: n._id,
      read: n.read,
      readAt: n.readAt,
      title: n.content?.title?.substring(0, 30)
    })));
    
    return NextResponse.json({
      success: true,
      modifiedCount: result.modifiedCount,
      notifications: updatedNotifications
    }, { status: 200, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate', 'Pragma': 'no-cache' } });
    
  } catch (error) {
    console.error('[API notifications] Error in PUT:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
});
