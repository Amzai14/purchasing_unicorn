// Client-side service for collection categories using API calls

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

/**
 * Get all categories for a user
 * @returns {Promise<Array>} Array of categories
 */
export async function getAllCategories() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/collection-categories`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch categories');
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching categories:', error);
    throw new Error('Failed to fetch categories');
  }
}

/**
 * Create a new category
 * @param {Object} categoryData - Category data
 * @returns {Promise<Object>} Created category
 */
export async function createCategory(categoryData) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/collection-categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(categoryData)
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to create category');
    }

    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Error creating category:', error);
    throw new Error('Failed to create category');
  }
}

/**
 * Update a category
 * @param {string} categoryId - Category ID
 * @param {Object} updateData - Update data
 * @returns {Promise<Object>} Updated category
 */
export async function updateCategory(categoryId, updateData) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/collection-categories/${categoryId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updateData)
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to update category');
    }

    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Error updating category:', error);
    throw new Error('Failed to update category');
  }
}

/**
 * Delete (archive) a category
 * @param {string} categoryId - Category ID
 * @returns {Promise<Object>} Archived category
 */
export async function deleteCategory(categoryId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/collection-categories/${categoryId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to delete category');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error deleting category:', error);
    throw new Error('Failed to delete category');
  }
}

/**
 * Assign a collection to a category
 * @param {string} collectionId - Collection ID
 * @param {string} categoryId - Category ID
 * @returns {Promise<Object>} Updated collection
 */
export async function assignCollectionToCategory(collectionId, categoryId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/collections/${collectionId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ category: categoryId })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to assign collection to category');
    }

    const data = await response.json();
    return data.collection;
  } catch (error) {
    console.error('Error assigning collection to category:', error);
    throw new Error('Failed to assign collection to category');
  }
}

/**
 * Get category by ID
 * @param {string} categoryId - Category ID
 * @returns {Promise<Object>} Category
 */
export async function getCategoryById(categoryId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/collection-categories/${categoryId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error('Failed to fetch category');
    }

    const data = await response.json();
    return data.data;
  } catch (error) {
    console.error('Error fetching category:', error);
    throw new Error('Failed to fetch category');
  }
}

// Backwards compatibility export used by FolderTree components
export { getAllCategories as getAllCollectionCategories };
