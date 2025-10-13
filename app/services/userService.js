'use client';

// Service utilisateur côté client - utilise localStorage et API calls
const USER_STORAGE_KEY = 'achatnews_user_data';

export async function createUser(userData) {
  try {
    // Appel API pour créer l'utilisateur
    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de la création de l\'utilisateur');
    }
    
    const user = await response.json();
    return user;
  } catch (error) {
    throw new Error(`Error creating user: ${error.message}`);
  }
}

export async function getUserById(id) {
  try {
    // Appel API pour récupérer l'utilisateur
    const response = await fetch(`/api/user/${id}`);
    if (!response.ok) {
      throw new Error('Utilisateur non trouvé');
    }
    return await response.json();
  } catch (error) {
    throw new Error(`Error fetching user by ID: ${error.message}`);
  }
}

export async function getUserByEmail(email) {
  try {
    // Appel API pour récupérer l'utilisateur par email
    const response = await fetch(`/api/user/email/${encodeURIComponent(email)}`);
    if (!response.ok) {
      throw new Error('Utilisateur non trouvé');
    }
    return await response.json();
  } catch (error) {
    throw new Error(`Error fetching user by email: ${error.message}`);
  }
}

export async function updateUser(id, updateData) {
  try {
    const response = await fetch(`/api/user/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updateData),
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour');
    }
    
    return await response.json();
  } catch (error) {
    throw new Error(`Error updating user: ${error.message}`);
  }
}

export async function deleteUser(id) {
  try {
    const response = await fetch(`/api/user/${id}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de la suppression');
    }
    
    return await response.json();
  } catch (error) {
    throw new Error(`Error deleting user: ${error.message}`);
  }
}

export async function updateUserPreferences(userId, preferences) {
  try {
    const response = await fetch(`/api/user/${userId}/preferences`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(preferences),
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de la mise à jour des préférences');
    }
    
    return await response.json();
  } catch (error) {
    throw new Error(`Error updating user preferences: ${error.message}`);
  }
}

export async function addCollectionToUser(userId, collectionId) {
  try {
    const response = await fetch(`/api/user/${userId}/collections`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ collectionId }),
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de l\'ajout de la collection');
    }
    
    return await response.json();
  } catch (error) {
    throw new Error(`Error adding collection to user: ${error.message}`);
  }
}

export async function removeCollectionFromUser(userId, collectionId) {
  try {
    const response = await fetch(`/api/user/${userId}/collections/${collectionId}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de la suppression de la collection');
    }
    
    return await response.json();
  } catch (error) {
    throw new Error(`Error removing collection from user: ${error.message}`);
  }
}

// Fonctions manquantes pour les paramètres utilisateur
export async function getUserSettings(userId) {
  try {
    // Utiliser localStorage pour les paramètres côté client
    if (typeof window !== 'undefined') {
      const settings = localStorage.getItem(`${USER_STORAGE_KEY}_${userId}_settings`);
      return settings ? JSON.parse(settings) : {};
    }
    
    // Fallback API
    const response = await fetch(`/api/user/${userId}/settings`);
    if (!response.ok) {
      return {};
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching user settings:', error);
    return {};
  }
}

export async function saveUserSettings(userId, settings) {
  try {
    // Sauvegarder dans localStorage côté client
    if (typeof window !== 'undefined') {
      localStorage.setItem(`${USER_STORAGE_KEY}_${userId}_settings`, JSON.stringify(settings));
    }
    
    // Sauvegarder via API
    const response = await fetch(`/api/user/${userId}/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(settings),
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de la sauvegarde des paramètres');
    }
    
    return await response.json();
  } catch (error) {
    throw new Error(`Error saving user settings: ${error.message}`);
  }
}

export async function updateUserSetting(userId, key, value) {
  try {
    const currentSettings = await getUserSettings(userId);
    const newSettings = { ...currentSettings, [key]: value };
    return await saveUserSettings(userId, newSettings);
  } catch (error) {
    throw new Error(`Error updating user setting: ${error.message}`);
  }
}

export async function getUserSetting(userId, key) {
  try {
    const settings = await getUserSettings(userId);
    return settings[key] || null;
  } catch (error) {
    throw new Error(`Error fetching user setting: ${error.message}`);
  }
}

// Fonctions pour l'export/import des données
export async function exportUserData(userId) {
  try {
    const response = await fetch(`/api/user/${userId}/export`);
    if (!response.ok) {
      throw new Error('Erreur lors de l\'export');
    }
    return await response.json();
  } catch (error) {
    throw new Error(`Error exporting user data: ${error.message}`);
  }
}

export async function importUserData(userId, data) {
  try {
    const response = await fetch(`/api/user/${userId}/import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de l\'import');
    }
    
    return await response.json();
  } catch (error) {
    throw new Error(`Error importing user data: ${error.message}`);
  }
}

export async function validateImportData(data) {
  try {
    if (!data || typeof data !== 'object') {
      return { valid: false, error: 'Invalid data format' };
    }
    
    if (!data.user || !data.exportDate) {
      return { valid: false, error: 'Missing required fields' };
    }
    
    return { valid: true };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

// Fonctions pour les sauvegardes
export async function createBackup(userId) {
  try {
    const userData = await exportUserData(userId);
    const backup = {
      userId,
      data: userData,
      createdAt: new Date().toISOString()
    };
    
    // Stocker dans localStorage pour le moment
    if (typeof window !== 'undefined') {
      const backups = JSON.parse(localStorage.getItem(`backups_${userId}`) || '[]');
      backups.push(backup);
      localStorage.setItem(`backups_${userId}`, JSON.stringify(backups));
    }
    
    return backup;
  } catch (error) {
    throw new Error(`Error creating backup: ${error.message}`);
  }
}

export async function restoreBackup(userId, backupId) {
  try {
    if (typeof window !== 'undefined') {
      const backups = JSON.parse(localStorage.getItem(`backups_${userId}`) || '[]');
      const backup = backups.find(b => b.createdAt === backupId);
      
      if (!backup) {
        throw new Error('Backup not found.');
      }
      
      await importUserData(userId, backup.data);
      return backup;
    }
    
    throw new Error('Backup restoration not available');
  } catch (error) {
    throw new Error(`Error restoring backup: ${error.message}`);
  }
}

export async function getBackupList(userId) {
  try {
    if (typeof window !== 'undefined') {
      const backups = JSON.parse(localStorage.getItem(`backups_${userId}`) || '[]');
      return backups.map(backup => ({
        id: backup.createdAt,
        createdAt: backup.createdAt,
        size: JSON.stringify(backup.data).length
      }));
    }
    
    return [];
  } catch (error) {
    throw new Error(`Error fetching backup list: ${error.message}`);
  }
}

// Fonctions pour les quotas (simplifiées pour un design épuré)
export function checkSummaryQuota() {
  // Simulation côté client - retourne toujours des valeurs par défaut
  if (typeof window === 'undefined') {
    return {
      user: null,
      canUse: true,
      reason: null
    };
  }

  // Récupérer les données utilisateur depuis localStorage
  const userData = localStorage.getItem('achatnews_user');
  if (!userData) {
    return {
      user: null,
      canUse: true,
      reason: null
    };
  }

  try {
    const user = JSON.parse(userData);
    
    // Retourne toujours des valeurs par défaut sans restrictions
    return {
      user,
      canUse: true,
      reason: null,
      dailyUsed: 0,
      monthlyUsed: 0,
      dailyLimit: 1000,
      monthlyLimit: 10000
    };
  } catch (error) {
    console.error('Erreur lors de la vérification des quotas:', error);
    return {
      user: null,
      canUse: true,
      reason: null
    };
  }
}

export function getCurrentUserStats() {
  const quotaCheck = checkSummaryQuota();
  
  if (!quotaCheck.user) {
    return null;
  }

  return {
    user: quotaCheck.user,
    quota: {
      dailyUsed: quotaCheck.dailyUsed || 0,
      monthlyUsed: quotaCheck.monthlyUsed || 0,
      dailyLimit: quotaCheck.dailyLimit || 1000,
      monthlyLimit: quotaCheck.monthlyLimit || 10000,
      dailyRemaining: (quotaCheck.dailyLimit || 1000) - (quotaCheck.dailyUsed || 0),
      monthlyRemaining: (quotaCheck.monthlyLimit || 10000) - (quotaCheck.monthlyUsed || 0)
    },
    canUseSummary: quotaCheck.canUse,
    reason: quotaCheck.reason
  };
}

export function updateCurrentUserQuotas(updates) {
  try {
    if (typeof window === 'undefined') {
      return false;
    }

    const userData = localStorage.getItem('achatnews_user');
    if (!userData) {
      return false;
    }

    const user = JSON.parse(userData);
    const quotaKey = `quota_${user.id || user.email}`;
    const currentQuota = JSON.parse(localStorage.getItem(quotaKey) || '{}');

    // Mettre à jour les quotas
    if (updates.dailySummaryQuota !== undefined) {
      currentQuota.dailyLimit = updates.dailySummaryQuota;
    }
    if (updates.monthlySummaryQuota !== undefined) {
      currentQuota.monthlyLimit = updates.monthlySummaryQuota;
    }

    localStorage.setItem(quotaKey, JSON.stringify(currentQuota));
    return true;
  } catch (error) {
    console.error('Erreur lors de la mise à jour des quotas:', error);
    return false;
  }
}
