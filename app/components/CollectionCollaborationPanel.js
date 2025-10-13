
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  fetchCollectionCollaboration,
  addCollectionComment,
  removeCollectionComment,
  inviteCollectionCollaborator,
  updateCollectionCollaboratorPermission,
  removeCollectionCollaborator,
  clearCollectionCollaborationCache,
} from '../services/collectionService';
import { Loader2, MessageSquare, Plus, Send, ShieldCheck, Trash2, UserPlus, RefreshCw } from 'lucide-react';
import CommentWithMentions from './CommentWithMentions';

const PERMISSION_OPTIONS = [
  { value: 'view', label: 'Viewer - Can only view' },
  { value: 'comment', label: 'Commenter - Can view and comment' },
  { value: 'contributor', label: 'Contributor - Can view, comment, and add articles' },
  { value: 'edit', label: 'Editor - Can view, comment, add and delete articles' }
];

function formatDate(value) {
  if (!value) {
    return '';
  }

  try {
    const date = new Date(value);
    return date.toLocaleString('fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch (error) {
    return String(value);
  }
}

function getInitials(name = '') {
  const parts = name.split(' ').filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export default function CollectionCollaborationPanel({
  collectionId,
  className = '',
  showSuccess,
  showError,
}) {
  const [collaboration, setCollaboration] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [accessError, setAccessError] = useState(null);
  const [removingCommentId, setRemovingCommentId] = useState(null);
  const [inviteForm, setInviteForm] = useState({ email: '', permission: 'view' });
  const [inviteLoading, setInviteLoading] = useState(false);
  const [updatingPermission, setUpdatingPermission] = useState({});
  const [removingCollaboratorId, setRemovingCollaboratorId] = useState(null);

  const canManageSharing = useMemo(() => collaboration?.access?.canManage, [collaboration]);
  const canComment = useMemo(() => {
    if (!collaboration) return false;
    return (
      collaboration.access?.isOwner ||
      collaboration.access?.canEdit ||
      collaboration.access?.canComment ||
      collaboration.access?.permission === 'comment' ||
      collaboration.access?.permission === 'contributor'
    );
  }, [collaboration]);

  useEffect(() => {
    if (!collectionId) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      setIsLoading(true);
      try {
        const data = await fetchCollectionCollaboration(collectionId);
        if (!cancelled) {
          setCollaboration(data);
        }
      } catch (error) {
        if (!cancelled) {
          setCollaboration(null);
          if (error.message === 'Accès non autorisé à cette collection') {
            setAccessError(error.message);
          } else {
            showError?.(error.message || 'Impossible de charger les informations de collaboration');
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [collectionId]); // Removed showError from dependencies to prevent infinite loops

  const refreshData = async () => {
    if (!collectionId) return;
    setIsRefreshing(true);
    try {
      setAccessError(null); // Clear any previous access error
      const data = await fetchCollectionCollaboration(collectionId, { forceRefresh: true });
      setCollaboration(data);
    } catch (error) {
      if (error.message === 'Accès non autorisé à cette collection') {
        setAccessError(error.message);
      } else {
        showError?.(error.message || 'Impossible de rafraichir les informations de collaboration');
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCommentAdded = (newComment) => {
    setCollaboration(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        comments: [...(prev.comments || []), newComment],
      };
    });
    showSuccess?.("Commentaire ajouté");
  };

  const handleDeleteComment = async (commentId) => {
    if (!commentId) {
      return;
    }

    setRemovingCommentId(commentId);
    try {
      await removeCollectionComment(collectionId, commentId);
      setCollaboration(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          comments: (prev.comments || []).filter(comment => comment.id !== commentId),
        };
      });
      showSuccess?.("Commentaire supprime");
    } catch (error) {
      showError?.(error.message || 'Erreur lors de la suppression du commentaire');
    } finally {
      setRemovingCommentId(null);
    }
  };

  const handleInvite = async (event) => {
    event.preventDefault();
    if (!inviteForm.email.trim()) {
      showError?.("Veuillez saisir une adresse email");
      return;
    }

    setInviteLoading(true);
    try {
      const collaborators = await inviteCollectionCollaborator(collectionId, inviteForm);
      setInviteForm({ email: '', permission: 'view' });
      setCollaboration(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          sharing: {
            ...(prev.sharing || {}),
            collaborators,
          },
        };
      });
      showSuccess?.("Collaborateur ajoute");
    } catch (error) {
      showError?.(error.message || "Erreur lors de l'ajout du collaborateur");
    } finally {
      setInviteLoading(false);
    }
  };

  const handlePermissionChange = async (collaboratorId, permission) => {
    setUpdatingPermission(prev => ({ ...prev, [collaboratorId]: true }));
    try {
      const collaborators = await updateCollectionCollaboratorPermission(collectionId, collaboratorId, permission);
      setCollaboration(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          sharing: {
            ...(prev.sharing || {}),
            collaborators,
          },
        };
      });
      showSuccess?.("Permissions mises a jour");
    } catch (error) {
      showError?.(error.message || 'Erreur lors de la mise a jour des permissions');
    } finally {
      setUpdatingPermission(prev => ({ ...prev, [collaboratorId]: false }));
    }
  };

  const handleRemoveCollaborator = async (collaboratorId) => {
    setRemovingCollaboratorId(collaboratorId);
    try {
      const collaborators = await removeCollectionCollaborator(collectionId, collaboratorId);
      setCollaboration(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          sharing: {
            ...(prev.sharing || {}),
            collaborators,
          },
        };
      });
      showSuccess?.("Collaborateur retire");
    } catch (error) {
      showError?.(error.message || 'Erreur lors du retrait du collaborateur');
    } finally {
      setRemovingCollaboratorId(null);
    }
  };

  const handleClearCache = () => {
    clearCollectionCollaborationCache(collectionId);
    showSuccess?.("Cache de collaboration reinitialise");
    refreshData();
  };

  if (isLoading) {
    return (
      <div className={`rounded-xl border border-gray-200 bg-white p-6 shadow-sm ${className}`}>
        <div className="flex items-center justify-center space-x-2 text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Chargement des informations de collaboration...</span>
        </div>
      </div>
    );
  }

  if (accessError) {
    return (
      <div className={`rounded-xl border border-red-200 bg-red-50 p-6 shadow-sm ${className}`}>
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Accès refusé</h3>
            <p className="mt-1 text-sm text-red-700">Vous n'avez pas les permissions nécessaires pour accéder aux informations de collaboration de cette collection.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!collaboration) {
    return (
      <div className={`rounded-xl border border-gray-200 bg-white p-6 shadow-sm ${className}`}>
        <p className="text-sm text-gray-500">Impossible de charger les informations de collaboration.</p>
        <button
          onClick={async () => {
            try {
              setAccessError(null); // Clear any previous access error
              const data = await fetchCollectionCollaboration(collectionId, { forceRefresh: true });
              setCollaboration(data);
            } catch (error) {
              if (error.message === 'Accès non autorisé à cette collection') {
                setAccessError(error.message);
              } else {
                showError?.(error.message || 'Impossible de charger les informations de collaboration');
              }
            }
          }}
          className="mt-4 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Reessayer
        </button>
      </div>
    );
  }

  const collaborators = collaboration.sharing?.collaborators || [];
  const comments = collaboration.comments || [];
  const activity = collaboration.activity || [];

  return (
    <div className={`rounded-xl border border-gray-200 bg-white shadow-sm ${className}`}>
      <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Collaboration</h2>
          <p className="text-sm text-gray-500">Partage, commentaires et activite collective</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={refreshData}
            className="inline-flex items-center rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
            disabled={isRefreshing}
          >
            {isRefreshing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}<span className="ml-2">Rafraichir</span>
          </button>
          <button
            onClick={handleClearCache}
            className="inline-flex items-center rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Effacer le cache
          </button>
        </div>
      </div>

      <div className="space-y-6 px-6 py-6">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center text-sm font-semibold uppercase tracking-wide text-gray-500">
              <ShieldCheck className="mr-2 h-4 w-4 text-blue-600" />
              Acces & partage
            </h3>
            {collaboration.sharing?.isPublic && (
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                Lien public actif
              </span>
            )}
          </div>

          <div className="rounded-lg border border-gray-200">
            <div className="border-b border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-600">
              Collaborateurs ({collaborators.length})
            </div>
            <div className="divide-y divide-gray-200">
              {collaborators.length === 0 && (
                <div className="px-4 py-6 text-sm text-gray-500">
                  Aucun collaborateur. Partagez cette collection pour travailler a plusieurs.
                </div>
              )}

              {collaborators.map(collaborator => {
                const isUpdating = Boolean(updatingPermission[collaborator.id]);
                const isRemoving = removingCollaboratorId === collaborator.id;
                const displayName = collaborator.user?.fullName || collaborator.team?.name || 'Collaborateur';
                const email = collaborator.user?.email || '';

                return (
                  <div key={collaborator.id} className="flex items-start justify-between px-4 py-3">
                    <div className="flex items-start space-x-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-600">
                        {getInitials(displayName)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{displayName}</p>
                        {email && <p className="text-xs text-gray-500">{email}</p>}
                        <p className="text-xs text-gray-400">
                          {collaborator.permission ? `Acces ${collaborator.permission}` : 'Acces non defini'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {canManageSharing ? (
                        <select
                          value={collaborator.permission}
                          onChange={(event) => handlePermissionChange(collaborator.id, event.target.value)}
                          disabled={isUpdating || isRemoving}
                          className="rounded-md border border-gray-200 bg-white px-2 py-1 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {PERMISSION_OPTIONS.map(option => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                          {collaborator.permission}
                        </span>
                      )}
                      {canManageSharing && (
                        <button
                          onClick={() => handleRemoveCollaborator(collaborator.id)}
                          disabled={isRemoving}
                          className="inline-flex items-center rounded-md border border-gray-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                        >
                          {isRemoving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                          <span className="ml-1">Retirer</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {canManageSharing && (
            <form onSubmit={handleInvite} className="mt-4 space-y-3 rounded-lg border border-dashed border-gray-300 p-4">
              <div className="flex items-center space-x-2 text-sm font-medium text-gray-600">
                <UserPlus className="h-4 w-4" />
                <span>Ajouter un collaborateur</span>
              </div>
              <div className="flex flex-col space-y-3 md:flex-row md:space-y-0 md:space-x-3">
                <input
                  type="email"
                  required
                  placeholder="Email collaborateur"
                  value={inviteForm.email}
                  onChange={(event) => setInviteForm(form => ({ ...form, email: event.target.value }))}
                  className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <select
                  value={inviteForm.permission}
                  onChange={(event) => setInviteForm(form => ({ ...form, permission: event.target.value }))}
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  {PERMISSION_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={inviteLoading}
                  className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
                >
                  {inviteLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  <span className="ml-2">Inviter</span>
                </button>
              </div>
            </form>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center text-sm font-semibold uppercase tracking-wide text-gray-500">
              <MessageSquare className="mr-2 h-4 w-4 text-blue-600" />
              Commentaires ({comments.length})
            </h3>
          </div>

          {canComment ? (
            <CommentWithMentions
              collectionId={collectionId}
              onCommentAdded={handleCommentAdded}
            />
          ) : (
            <div className="mb-4">
              <div className="rounded-lg border border-dashed border-gray-300 p-4">
                <p className="text-sm text-gray-500">
                  Vous n'avez pas la permission de commenter cette collection. Vous pouvez commenter si vous êtes propriétaire, éditeur, ou si un administrateur vous attribue le droit "comment" dans la section "Accès & partage".
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {comments.length === 0 && (
              <p className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500">
                Aucun commentaire pour le moment. Engagez la conversation avec votre equipe.
              </p>
            )}

            {comments.map(comment => {
              const isRemoving = removingCommentId === comment.id;
              const canRemove = canManageSharing || comment.author?.id === collaboration.access?.currentUserId;
              return (
                <div key={comment.id} className="rounded-lg border border-gray-200 p-4">
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{comment.author?.fullName || 'Collaborateur'}</p>
                      <p className="text-xs text-gray-400">{formatDate(comment.createdAt)}</p>
                    </div>
                    {canRemove && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        disabled={isRemoving}
                        className="inline-flex items-center rounded-md border border-gray-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        {isRemoving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                        <span className="ml-1">Supprimer</span>
                      </button>
                    )}
                  </div>
                  <p className="whitespace-pre-line text-sm text-gray-700">{comment.message}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Activite recente</h3>
          </div>
          <div className="space-y-3">
            {activity.length === 0 && (
              <p className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500">
                Aucune activite recente.
              </p>
            )}
            {activity.slice(0, 6).map(event => (
              <div
                key={event.id || `${event.type}-${event.createdAt}`}
                className="rounded-lg border border-gray-200 bg-gray-50 p-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-800">{event.message || event.type}</p>
                  <span className="text-xs text-gray-400">{formatDate(event.createdAt)}</span>
                </div>
                {event.user && (
                  <p className="text-xs text-gray-500">Par {event.user.fullName || event.user.email}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
