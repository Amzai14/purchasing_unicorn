'use client';

import { useState } from 'react';
import { deleteFeed } from '../services/feedManagerService';
import Modal from './Modal';
import { PremiumFeedComposer } from './PremiumFeedForm';

export default function PremiumFeedEditForm({
  feed,
  onClose,
  onSuccess,
  onFeedUpdated,
  onPreview,
  onFeedDeleted,
  layout = 'modal'
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleDelete = async () => {
    if (!feed) {
      setDeleteError('Feed introuvable.');
      return;
    }

    const feedId = feed.id || feed._id;
    if (!feedId) {
      setDeleteError('Identifiant du feed manquant.');
      return;
    }

    try {
      setIsDeleting(true);
      setDeleteError('');
      await deleteFeed(feedId);
      onFeedDeleted?.(feed);
      onFeedUpdated?.(null);
      onSuccess?.();
      onClose?.();
      setShowDeleteConfirm(false);
    } catch (error) {
      setDeleteError(error.message || 'Suppression impossible pour le moment.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <PremiumFeedComposer
        mode="edit"
        layout={layout}
        feed={feed}
        onClose={onClose}
        onSuccess={onSuccess}
        onFeedUpdated={onFeedUpdated}
        onPreview={onPreview}
        onRequestDelete={() => {
          setDeleteError('');
          setShowDeleteConfirm(true);
        }}
      />

      {showDeleteConfirm && (
        <Modal
          isOpen={showDeleteConfirm}
          onClose={() => {
            if (!isDeleting) {
              setDeleteError('');
              setShowDeleteConfirm(false);
            }
          }}
          title="Supprimer ce feed"
          description="Cette action est definitive."
          size="sm"
        >
          <div className="space-y-5 px-6 py-5">
            {deleteError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
                {deleteError}
              </div>
            )}
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Confirmez la suppression de <span className="font-semibold">{feed?.title || 'ce feed'}</span>. Les abonnements rattaches seront desactives.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!isDeleting) {
                    setDeleteError('');
                    setShowDeleteConfirm(false);
                  }
                }}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300/80 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-slate-600 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-900/60 dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-900"
                disabled={isDeleting}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-rose-500 dark:text-slate-900 dark:hover:bg-rose-400 dark:focus-visible:ring-rose-300"
              >
                {isDeleting ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}




