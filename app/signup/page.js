/**
 * Page d'inscription utilisateur
 * 
 * Fonctionnalités :
 * - Création de compte avec email/mot de passe
 * - Validation des champs
 * - Confirmation de mot de passe
 * - Gestion des erreurs
 * - Redirection après inscription
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import LandingHeader from '../components/LandingHeader';
import LandingFooter from '../components/LandingFooter';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    company: '',
    organizationName: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ 
      ...prev, 
      [name]: value,
      // Auto-fill organization name when company changes
      ...(name === 'company' && !prev.organizationName ? { organizationName: value } : {})
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }
    if (!agreedToTerms) {
      setError('Vous devez accepter les conditions d\'utilisation et la politique de confidentialité');
      return;
    }
    setLoading(true);
    try {
      // Create user account
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          company: form.company,
          organizationName: form.organizationName,
        }),
      });
      
      const data = await res.json();
      
      if (data.success) {
        // Auto sign-in after successful registration
        const signInResult = await signIn('credentials', {
          email: form.email,
          password: form.password,
          redirect: false
        });
        
        if (signInResult?.ok) {
          router.push('/dashboard');
        } else {
          setError('Compte créé mais erreur de connexion. Veuillez vous connecter manuellement.');
        }
      } else {
        setError(data.error || 'Erreur lors de la création du compte');
      }
    } catch (err) {
      console.error(err);
      setError('Erreur de connexion. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <LandingHeader />
      <div className="flex items-center justify-center p-4 pt-24">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8 space-y-6"
      >
        <h1 className="text-2xl font-bold text-center text-gray-900 dark:text-white">Créer un compte</h1>

        {error && (
          <p className="text-sm text-red-600 text-center dark:text-red-400">{error}</p>
        )}

        <div className="space-y-2">
          <Label htmlFor="firstName">Prénom</Label>
          <Input
            id="firstName"
            name="firstName"
            placeholder="Prénom"
            value={form.firstName}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Nom</Label>
          <Input
            id="lastName"
            name="lastName"
            placeholder="Nom"
            value={form.lastName}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            name="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company">Entreprise</Label>
          <Input
            id="company"
            name="company"
            placeholder="Entreprise"
            value={form.company}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="organizationName">Nom de l'organisation (optionnel)</Label>
          <Input
            id="organizationName"
            name="organizationName"
            placeholder="Nom de l'organisation (optionnel)"
            value={form.organizationName}
            onChange={handleChange}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Mot de passe</Label>
          <Input
            id="password"
            type="password"
            name="password"
            placeholder="Mot de passe"
            value={form.password}
            onChange={handleChange}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
          <Input
            id="confirmPassword"
            type="password"
            name="confirmPassword"
            placeholder="Confirmer le mot de passe"
            value={form.confirmPassword}
            onChange={handleChange}
            required
          />
        </div>

        <div className="flex items-start space-x-2">
          <input
            type="checkbox"
            id="terms"
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
            className="mt-1"
          />
          <label htmlFor="terms" className="text-sm text-gray-600 dark:text-gray-400">
            J'accepte les{' '}
            <Link href="/terms" className="text-blue-600 hover:underline">
              conditions d'utilisation
            </Link>{' '}
            et la{' '}
            <Link href="/privacy" className="text-blue-600 hover:underline">
              politique de confidentialité
            </Link>
          </label>
        </div>

        <Button
          type="submit"
          disabled={loading || !agreedToTerms}
          className="w-full"
        >
          {loading ? 'Création…' : 'Créer mon compte'}
        </Button>

        <p className="text-xs text-center text-gray-500 dark:text-gray-400">
          Déjà un compte?{' '}
          <Link href="/signin" className="text-blue-600 hover:underline">
            Se connecter
          </Link>
        </p>
      </form>
      </div>
      <LandingFooter />
    </div>
  );
}