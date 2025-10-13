# User Invite Debugging Guide

## Overview
The user invite feature has comprehensive debugging logs to help identify issues. This guide explains how to read and interpret these logs.

## How to Debug User Invite Issues

### Step 1: Open Browser Console
Open the browser's developer console (F12) before attempting to invite a user.

### Step 2: Attempt to Invite a User
1. Click "Add User" button
2. Fill in the form with:
   - Email
   - First Name
   - Last Name
   - Job Title (optional)
   - Department
   - Role
   - Permissions
3. Click "Send Invitation"

### Step 3: Review Client-Side Logs
Look for this log in the browser console:
```
[handleAddUser] Sending invitation with data: { email: "...", firstName: "...", ... }
```

**Verify**:
- All required fields are present
- Field names match API expectations (`firstName`, not `first_name`)
- Email is valid format

If you see an error:
```
[handleAddUser] Error response: { status: 400, error: { ... } }
```

Note the error message for Step 4.

### Step 4: Review Server-Side Logs
Check the terminal/server logs for detailed flow:

#### 4.1 Authentication Check
```
[API /api/admin/organization/users/invite] Starting invite process...
[API /api/admin/organization/users/invite] Auth successful: {
  userId: "...",
  userRole: "admin" or "superadmin",
  organizationRole: "owner" or "admin",
  tenantContext: "present" or "missing"
}
```

**What to check**:
- `userRole` should be "admin" or "superadmin"
- `organizationRole` should be "owner" or "admin" (for org admins)
- `tenantContext` should be "present" (for org admins)

#### 4.2 Target Organization Determination
```
[API /api/admin/organization/users/invite] Determining target org: {
  isSuperadmin: true/false,
  queryTenantId: "..." or null,
  hasTenantContext: true/false,
  tenantContextTenantId: "..."
}
```

**For Org Admins** (`isSuperadmin: false`):
- `hasTenantContext` should be `true`
- `tenantContextTenantId` should have a value

Next log should be:
```
[API /api/admin/organization/users/invite] Getting target org: {
  fromContext: true/false,
  tenantId: "..."
}
```

If organization needs to be fetched from DB:
```
[API /api/admin/organization/users/invite] Fetching org from DB...
[API /api/admin/organization/users/invite] Fetched org: "found" or "not found"
```

**For Superadmins** (`isSuperadmin: true`):
- `queryTenantId` should be present (passed via URL query param)

#### 4.3 Authorization Check
```
[API /api/admin/organization/users/invite] Checking org role: "owner"
[API /api/admin/organization/users/invite] Authorization passed, target org: ObjectId("...")
```

#### 4.4 Request Body Validation
```
[API /api/admin/organization/users/invite] Request body: {
  "email": "...",
  "firstName": "...",
  "lastName": "...",
  ...
}

[API /api/admin/organization/users/invite] Parsed fields: {
  email: "...",
  firstName: "...",
  lastName: "...",
  ...
}
```

**Verify**:
- All required fields are present
- Values are not undefined or empty strings

If validation fails:
```
[API /api/admin/organization/users/invite] Validation failed: {
  email: true/false,
  firstName: true/false,
  lastName: true/false
}
```

#### 4.5 Database Operations
```
[API /api/admin/organization/users/invite] Database connected
[API /api/admin/organization/users/invite] Existing user check: {
  email: "...",
  existingUser: "found" or "not found",
  ...
}
```

If user already exists and is in the same org:
```
[API /api/admin/organization/users/invite] Existing user tenant compare: User is already a member of this organization
```

### Common Error Patterns

#### Error: "Organization context missing" (400)
**Cause**: Org admin user doesn't have tenantContext  
**Check**:
- User's `tenantId` field in database
- Token includes `tenantId`
- Tenant context middleware is working

**Fix**: Ensure user is assigned to an organization

#### Error: "Tenant ID is required for superadmin invitations" (400)
**Cause**: Superadmin didn't pass `tenantId` query parameter  
**Check**: URL should be `/api/admin/organization/users/invite?tenantId=...`  
**Fix**: Ensure frontend passes tenantId in query params for superadmin

#### Error: "Organization not found" (404)
**Cause**: Target organization doesn't exist  
**Check**: 
- Organization with that tenantId exists in database
- TenantId is correct (not just org name)

#### Error: "Access denied - organization admin required" (403)
**Cause**: User's organizationRole is not 'admin' or 'owner'  
**Check**: User's `organizationRole` field in database  
**Fix**: Update user's organizationRole to 'admin' or 'owner'

#### Error: "Email, first name, and last name are required" (400)
**Cause**: Form data is missing required fields  
**Check**: 
- Browser console for `[handleAddUser] Sending invitation with data`
- Ensure UserInviteModal is sending all fields
**Fix**: Check form validation and data structure

#### Error: "User is already a member of this organization" (400)
**Cause**: User with that email already exists in the organization  
**Check**: Server logs for existing user details  
**Fix**: Use a different email or remove existing user first

#### Error: "MongooseError: Operation buffering timed out" (500)
**Cause**: Database connection not established before query  
**Check**: Should be fixed with `dbConnect()` call in tenantContext  
**Fix**: Verify `dbConnect()` is called before any Organization queries

### Log Flow Example (Successful Invite)

```
1. [API /api/admin/organization/users/invite] Starting invite process...
2. [API /api/admin/organization/users/invite] Auth successful: { userId: "...", userRole: "admin", organizationRole: "owner", tenantContext: "present" }
3. [API /api/admin/organization/users/invite] Determining target org: { isSuperadmin: false, queryTenantId: null, hasTenantContext: true, tenantContextTenantId: "..." }
4. [API /api/admin/organization/users/invite] Getting target org: { fromContext: true, tenantId: "..." }
5. [API /api/admin/organization/users/invite] Checking org role: "owner"
6. [API /api/admin/organization/users/invite] Authorization passed, target org: ObjectId("...")
7. [API /api/admin/organization/users/invite] Request body: { ... }
8. [API /api/admin/organization/users/invite] Parsed fields: { ... }
9. [API /api/admin/organization/users/invite] Validation passed, proceeding...
10. [API /api/admin/organization/users/invite] Database connected
11. [API /api/admin/organization/users/invite] Existing user check: { email: "...", existingUser: "not found", ... }
12. [API /api/admin/organization/users/invite] Creating new user for invite: ObjectId("...")
13. [API /api/admin/organization/users/invite] User saved successfully: ObjectId("...")
14. [API /api/admin/organization/users/invite] Audit log created
15. POST /api/admin/organization/users/invite 200 in XXXms
```

## Testing Checklist

### Org Admin Invite
- [ ] Login as org admin
- [ ] Navigate to Users page
- [ ] Click "Add User"
- [ ] Fill form completely
- [ ] Submit
- [ ] Check browser console for client logs
- [ ] Check terminal for server logs
- [ ] Verify 200 response or note exact error

### Superadmin Invite
- [ ] Login as superadmin
- [ ] Navigate to `/admin/system/organizations`
- [ ] Click "Users" for an organization
- [ ] Click "Add User"
- [ ] Fill form completely
- [ ] Submit
- [ ] Check browser console for client logs
- [ ] Check terminal for server logs
- [ ] Verify 200 response or note exact error
- [ ] Verify `tenantId` query param is present in request

## Quick Fixes

### If auth fails:
1. Check user's JWT token is valid
2. Verify user has correct role and organizationRole
3. Try logging out and back in

### If validation fails:
1. Check form data structure in browser console
2. Verify all required fields are being sent
3. Check for typos in field names

### If organization not found:
1. Verify organization exists in database
2. Check tenantId format (ObjectId vs string)
3. Ensure tenantContext middleware is working

### If database timeout:
1. Verify MongoDB is running
2. Check `dbConnect()` is called in tenantContext.js
3. Check network/firewall isn't blocking connection

## Additional Resources
- `app/api/admin/organization/users/invite/route.js` - Full invite route code
- `app/admin/organization/users/page.js` - Client-side invite handler
- `app/components/admin/users/UserInviteModal.js` - Invite form component
- `app/lib/tenantContext.js` - Tenant context middleware

