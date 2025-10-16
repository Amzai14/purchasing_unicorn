import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "./app/lib/mongo-adapter";
import { dbConnect } from "./app/lib/mongodb";
import User from "./app/models/User";
import bcrypt from "bcryptjs";

const isProd = process.env.NODE_ENV === 'production';
const resolvedSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || (!isProd ? 'dev-secret-change-me' : undefined);


const config = {
  secret: resolvedSecret,
  trustHost: true,
  basePath: '/api/auth',
  // Temporarily disable adapter to test basic functionality
  // adapter: MongoDBAdapter(clientPromise),
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        try {
          await dbConnect();
          
          const user = await User.findOne({ 
            email: credentials.email.toLowerCase() 
          }).select('+password');
          
          if (!user) {
            return null;
          }

          const isValid = await bcrypt.compare(credentials.password, user.password);
          if (!isValid) {
            return null;
          }

          return {
            id: user._id.toString(),
            email: user.email,
            name: `${user.firstName} ${user.lastName}`,
            image: user.avatar,
            tenantId: user.tenantId,
            role: user.role,
            organizationRole: user.organizationRole,
            firstName: user.firstName,
            lastName: user.lastName,
            company: user.company
          };
        } catch (error) {
          console.error('Auth error:', error);
          return null;
        }
      }
    }),
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : [])
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      // For OAuth providers, create or update user in our database
      if (account?.provider === "google") {
        try {
          await dbConnect();
          
          let existingUser = await User.findOne({ email: user.email });
          
          if (!existingUser) {
            // Create new user for Google OAuth
            const newUser = new User({
              email: user.email,
              firstName: user.name?.split(' ')[0] || '',
              lastName: user.name?.split(' ').slice(1).join(' ') || '',
              avatar: user.image,
              emailVerified: true,
              emailVerifiedDate: new Date(),
              role: 'user',
              status: 'active',
              createdAt: new Date(),
              subscriptionStatus: 'inactive'
            });
            
            await newUser.save();
            user.id = newUser._id.toString();
            user.tenantId = newUser.tenantId;
            user.organizationRole = newUser.organizationRole;
            user.role = newUser.role;
          } else {
            // Update existing user with OAuth info
            if (!existingUser.avatar && user.image) {
              existingUser.avatar = user.image;
            }
            if (!existingUser.emailVerified) {
              existingUser.emailVerified = true;
              existingUser.emailVerifiedDate = new Date();
            }
            await existingUser.save();
            
            user.id = existingUser._id.toString();
            user.tenantId = existingUser.tenantId;
            user.organizationRole = existingUser.organizationRole;
            user.role = existingUser.role;
            user.firstName = existingUser.firstName;
            user.lastName = existingUser.lastName;
            user.company = existingUser.company;
          }
        } catch (error) {
          console.error('OAuth sign in error:', error);
          return false;
        }
      }
      
      return true;
    },
    async session({ session, token }) {
      // With strategy: 'jwt', enrich session from token
      if (token) {
        session.user = session.user || {};
        session.user.id = token.id || token.sub || session.user.id;
        session.user.tenantId = token.tenantId ?? session.user.tenantId;
        session.user.organizationRole = token.organizationRole ?? session.user.organizationRole;
        session.user.role = token.role ?? session.user.role;
        session.user.firstName = token.firstName ?? session.user.firstName;
        session.user.lastName = token.lastName ?? session.user.lastName;
        session.user.company = token.company ?? session.user.company;
      }
      return session;
    },
    async jwt({ token, user, account }) {
      // For credentials provider, add user data to token
      if (user) {
        token.id = user.id;
        token.tenantId = user.tenantId;
        token.organizationRole = user.organizationRole;
        token.role = user.role;
        token.firstName = user.firstName;
        token.lastName = user.lastName;
        token.company = user.company;
      }
      return token;
    }
  },
  pages: {
    signIn: '/signin',
    signUp: '/signup',
  },
  debug: process.env.NODE_ENV === 'development',
};

export const { handlers, signIn, signOut, auth } = NextAuth(config);
