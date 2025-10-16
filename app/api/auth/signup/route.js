import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import User from '@/models/User';
import Organization from '@/models/Organization';

export async function POST(request) {
  try {
    const { email, password, firstName, lastName, company, organizationName } = await request.json();

    // Validation
    if (!email || !password || !firstName || !lastName) {
      return NextResponse.json(
        { success: false, error: 'Tous les champs obligatoires doivent être remplis' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'Le mot de passe doit contenir au moins 8 caractères' },
        { status: 400 }
      );
    }

    // Connect to database
    await dbConnect();

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Un compte avec cet email existe déjà' },
        { status: 409 }
      );
    }

    // Create user
    const newUser = new User({
      email: email.toLowerCase(),
      // Let the Mongoose pre-save hook hash the password
      password: password,
      firstName,
      lastName,
      company: company || '',
      role: 'user',
      status: 'active',
      createdAt: new Date(),
      subscriptionStatus: 'inactive'
    });

    await newUser.save();

    // Create organization if organizationName is provided
    let organization = null;
    if (organizationName) {
      // Generate a safe subdomain/slug for optional use
      const slug = organizationName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 50);

      // If an organization with the same slug already exists, attach user to it
      const existingOrg = await Organization.findOne({ tenantId: slug });

      if (existingOrg) {
        organization = existingOrg;
        newUser.tenantId = existingOrg.tenantId;
        newUser.organizationRole = 'member';
        await newUser.save();
      } else {
        organization = new Organization({
          name: organizationName,
          description: `Organization for ${organizationName}`,
          company: {
            name: company || organizationName,
            industry: 'Other',
            size: 'sme'
          },
          owner: newUser._id,
          // Explicitly set a compliant tenantId (lowercase, numbers, hyphens)
          tenantId: slug || undefined,
          subdomain: slug || undefined,
          createdAt: new Date()
        });

        await organization.save();

        // Update user with tenantId and organizationRole
        newUser.tenantId = organization.tenantId;
        newUser.organizationRole = 'owner';
        await newUser.save();
      }
    }

    return NextResponse.json({
      success: true,
      user: {
        id: newUser._id.toString(),
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        company: newUser.company,
        role: newUser.role,
        tenantId: newUser.tenantId,
        organizationRole: newUser.organizationRole
      }
    });

  } catch (error) {
    console.error('Signup error:', error);
    // Surface a safer error in development to help debugging duplicate key errors, etc.
    const message = process.env.NODE_ENV === 'development' && error?.message ? error.message : 'Erreur interne du serveur';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}