/**
 * Service d'authentification
 * 
 * Gère :
 * - Inscription des utilisateurs
 * - Connexion/déconnexion
 * - Validation des sessions
 * - Gestion des mots de passe
 * - Intégration avec le système de quotas
 */

// Removed non-existent imports: createOrGetUser, setCurrentUser, getCurrentUser

// Clé pour stocker les données d'authentification
const AUTH_STORAGE_KEY = 'achatnews_auth';
const SESSION_STORAGE_KEY = 'achatnews_session';

/**
 * Hache un mot de passe (simulation simple pour le MVP)
 * En production, utiliser bcrypt ou une solution similaire
 * @param {string} password - Mot de passe à hacher
 * @returns {string} Mot de passe haché
 */
function hashPassword(password) {
  // Simulation simple - en production, utiliser bcrypt
  return btoa(password + 'achatnews_salt_2024');
}

/**
 * Vérifie un mot de passe
 * @param {string} password - Mot de passe en clair
 * @param {string} hashedPassword - Mot de passe haché
 * @returns {boolean} True si le mot de passe correspond
 */
function verifyPassword(password, hashedPassword) {
  return hashPassword(password) === hashedPassword;
}

/**
 * Sauvegarde les données d'authentification
 * @param {Object} authData - Données d'authentification
 */
function saveAuthData(authData) {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));
  } catch (error) {
    console.error('Erreur lors de la sauvegarde des données d\'authentification:', error);
  }
}

/**
 * Récupère les données d'authentification
 * @returns {Object|null} Données d'authentification ou null
 */
function getAuthData() {
  if (typeof window === 'undefined') return null;
  
  try {
    const data = localStorage.getItem(AUTH_STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Erreur lors de la récupération des données d\'authentification:', error);
    return null;
  }
}

/**
 * Récupère un utilisateur par email depuis le stockage
 * @param {string} email - Email de l'utilisateur
 * @returns {Object|null} Données utilisateur ou null
 */
function getUserByEmail(email) {
  if (typeof window === 'undefined') return null;
  
  try {
    const authData = getAuthData();
    if (!authData || !authData.users) return null;
    
    return authData.users.find(user => user.email.toLowerCase() === email.toLowerCase()) || null;
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error);
    return null;
  }
}

/**
 * Sauvegarde un utilisateur dans le stockage d'authentification
 * @param {Object} userData - Données utilisateur
 */
function saveUserAuth(userData) {
  try {
    let authData = getAuthData() || { users: [] };
    
    const existingIndex = authData.users.findIndex(u => u.email === userData.email);
    if (existingIndex >= 0) {
      authData.users[existingIndex] = userData;
    } else {
      authData.users.push(userData);
    }
    
    saveAuthData(authData);
  } catch (error) {
    console.error('Erreur lors de la sauvegarde de l\'utilisateur:', error);
    throw error;
  }
}

/**
 * Crée une session utilisateur
 * @param {Object} user - Données utilisateur
 * @returns {string} Token de session
 */
function createSession(user) {
  if (typeof window === 'undefined') return null;
  
  try {
    const sessionData = {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      company: user.company,
      loginTime: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24h
    };
    
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
    return btoa(JSON.stringify({ email: user.email, timestamp: Date.now() }));
  } catch (error) {
    console.error('Erreur lors de la création de la session:', error);
    return null;
  }
}

/**
 * Vérifie si une session est valide
 * @returns {Object|null} Données de session ou null
 */
async function validateSession() {
  if (typeof window === 'undefined') return null;
  
  try {
    const response = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include', // Important: include cookies
    });
    
    if (!response.ok) {
      // Session invalide, nettoyer le localStorage
      localStorage.removeItem('currentUser');
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    
    const data = await response.json();
    
    // Mettre à jour le localStorage avec les données fraîches
    localStorage.setItem('currentUser', JSON.stringify(data.user));
    localStorage.setItem('isAuthenticated', 'true');
    
    return data.user;
  } catch (error) {
    console.error('Erreur lors de la validation de la session:', error);
    // En cas d'erreur réseau, vérifier le localStorage comme fallback
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    
    if (!isAuthenticated || !currentUser) {
      return null;
    }
    
    return currentUser;
  }
}

/**
 * Inscrit un nouvel utilisateur
 * @param {Object} userData - Données d'inscription
 * @returns {Promise<Object>} Résultat de l'inscription
 */
export async function registerUser(userData) {
  try {
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies
      body: JSON.stringify(userData),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Erreur de création de compte');
    }
    
    // Stocker les données utilisateur localement
    localStorage.setItem('currentUser', JSON.stringify(data.user));
    localStorage.setItem('isAuthenticated', 'true');
    
    return {
      success: true,
      user: data.user
    };
  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Connecte un utilisateur via API
 * @param {string} email - Email de l'utilisateur
 * @param {string} password - Mot de passe
 * @returns {Promise<Object>} Résultat de la connexion
 */
export async function loginUser(email, password) {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // Include cookies
      body: JSON.stringify({ email, password }),
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Erreur de connexion');
    }
    
    // Stocker les données utilisateur localement pour compatibilité
    localStorage.setItem('currentUser', JSON.stringify(data.user));
    localStorage.setItem('isAuthenticated', 'true');
    
    return {
      success: true,
      user: data.user
    };
  } catch (error) {
    console.error('Erreur lors de la connexion:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Déconnecte l'utilisateur actuel via API
 * @returns {Promise<Object>} Résultat de la déconnexion
 */
export async function logoutUser() {
  try {
    if (typeof window === 'undefined') {
      return { success: true };
    }
    
    // Appeler l'API de déconnexion
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include', // Include cookies
    });
    
    // Nettoyer le localStorage
    localStorage.removeItem('currentUser');
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem(SESSION_STORAGE_KEY);
    
    return { success: true };
    
  } catch (error) {
    console.error('Erreur lors de la déconnexion:', error);
    // Même en cas d'erreur API, on nettoie le localStorage
    localStorage.removeItem('currentUser');
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem(SESSION_STORAGE_KEY);
    
    return { success: true };
  }
}

/**
 * Récupère l'utilisateur actuellement connecté
 * @returns {Object|null} Utilisateur connecté ou null
 */
export async function getCurrentAuthUser() {
  try {
    const user = await validateSession();
    if (!user) return null;
    
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      company: user.company,
      role: user.role
    };
    
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur connecté:', error);
    return null;
  }
}

/**
 * Vérifie si un utilisateur est connecté
 * @returns {boolean} True si connecté
 */
export async function isAuthenticated() {
  const user = await getCurrentAuthUser();
  return user !== null;
}

/**
 * Initialise l'authentification au démarrage de l'application
 * @returns {Promise<Object|null>} Utilisateur connecté ou null
 */
export async function initializeAuth() {
  try {
    const user = await validateSession();
    return user;
  } catch (error) {
    console.error('Erreur lors de l\'initialisation de l\'authentification:', error);
    return null;
  }
}

/**
 * Change le mot de passe d'un utilisateur
 * @param {string} currentPassword - Mot de passe actuel
 * @param {string} newPassword - Nouveau mot de passe
 * @returns {Promise<Object>} Résultat du changement
 */
export async function changePassword(currentPassword, newPassword) {
  try {
    const currentUser = await getCurrentAuthUser();
    if (!currentUser) {
      return {
        success: false,
        error: 'Utilisateur non connecté'
      };
    }
    
    const user = getUserByEmail(currentUser.email);
    if (!user) {
      return {
        success: false,
        error: 'Utilisateur introuvable'
      };
    }
    
    // Vérifier le mot de passe actuel
    if (!verifyPassword(currentPassword, user.password)) {
      return {
        success: false,
        error: 'Mot de passe actuel incorrect'
      };
    }
    
    // Mettre à jour le mot de passe
    user.password = hashPassword(newPassword);
    user.passwordChangedAt = new Date().toISOString();
    saveUserAuth(user);
    
    return { success: true };
    
  } catch (error) {
    console.error('Erreur lors du changement de mot de passe:', error);
    return {
      success: false,
      error: 'Une erreur est survenue lors du changement de mot de passe'
    };
  }
}

export default {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentAuthUser,
  isAuthenticated,
  initializeAuth,
  changePassword
};