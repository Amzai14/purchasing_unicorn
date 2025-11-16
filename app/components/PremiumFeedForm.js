"use client";

import { useState, useCallback } from "react";
import {
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DocumentTextIcon,
  AdjustmentsHorizontalIcon,
  EyeIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

import { addFeed, updateFeed } from "../services/feedManagerService";
import { getArticlesForFeed, formatRelativeTime } from "../services/feedService";
import { toast } from 'sonner';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Button } from './ui/button';

/* ---------- Preview Modal ---------- */
function PreviewModal({ open, onClose, articles, loading, filters }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-full sm:max-w-3xl md:max-w-4xl max-h-[95vh] sm:max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center px-4 py-3 sm:px-6 sm:py-4 border-b">
          <div>
            <h3 className="text-lg font-semibold text-prussian-blue flex items-center gap-2">
              <EyeIcon className="w-5 h-5 text-cerulean" />
              Aperçu du feed
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Filtres actifs: {[
                filters?.includeKeywords && 'mots-clés',
                filters?.exactPhrase && 'phrase exacte',
                filters?.intitle && 'intitle',
                filters?.website && 'site web',
                filters?.excludeWords && 'exclusions'
              ].filter(Boolean).join(', ') || 'aucun'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded hover:bg-slate-100 transition"
          >
            <XMarkIcon className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Articles */}
        <div className="flex-1 px-4 py-4 sm:px-6 sm:py-6 overflow-y-auto flex-1 min-h-0 bg-slate-50 space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cerulean mx-auto mb-4"></div>
              <p className="text-slate-500 italic">Récupération des articles avec vos filtres...</p>
            </div>
          ) : articles && articles.length > 0 ? (
            articles.map((a, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border shadow-sm p-4 space-y-2"
              >
                <a
                  href={a.link}
                  target="_blank"
                  className="font-semibold text-prussian-blue hover:underline"
                >
                  {a.title}
                </a>
                <p className="text-sm text-slate-600">{a.contentSnippet}</p>
                <span className="text-xs text-slate-400">{formatRelativeTime(a.pubDate)}</span>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <p className="text-slate-500 italic">Aucun article trouvé avec ces critères. Essayez d'élargir vos filtres.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 sm:px-6 sm:py-4 border-t flex justify-end flex-shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Main Component ---------- */
export default function PremiumFeedForm({
  mode = "create",
  feed = null,
  onClose,
  onFeedAdded,
  onFeedUpdated,
}) {
  const [step, setStep] = useState(1);
  const [openPreview, setOpenPreview] = useState(false);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState(
    feed || {
      title: "",
      description: "",
      familleAchat: "",
      language: "fr",
      sourceMode: "google-news", // google-news | rss | hybrid
      includeKeywords: "",
      exactPhrase: "",
      excludeWords: "",
      website: "",
      intitle: "",
      dateFilter: "",
      urls: [""],
    }
  );

  /* ---------- Helpers ---------- */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const updateRssFeed = (index, value) => {
    setFormData((prev) => {
      const urls = [...prev.urls];
      urls[index] = value;
      return { ...prev, urls };
    });
  };

  const addRssFeed = () => {
    setFormData((prev) => ({ ...prev, urls: [...prev.urls, ""] }));
  };

  const removeRssFeed = (index) => {
    setFormData((prev) => {
      const urls = prev.urls.filter((_, i) => i !== index);
      return { ...prev, urls: urls.length > 0 ? urls : [""] };
    });
  };

  const buildFeedPayload = useCallback(() => {
    const title = formData.title.trim();
    if (!title) throw new Error("Le titre est obligatoire.");

    const useGoogle =
      formData.sourceMode === "google-news" || formData.sourceMode === "hybrid";
    const useRss =
      formData.sourceMode === "rss" || formData.sourceMode === "hybrid";

    if (useGoogle) {
      if (
        !formData.includeKeywords &&
        !formData.exactPhrase &&
        !formData.website &&
        !formData.intitle
      ) {
        throw new Error("Ajoutez au moins un critère de recherche (mots-clés, phrase exacte, site web, ou mots dans le titre).");
      }
    }

    if (useRss) {
      const urls = formData.urls.filter((u) => u.trim().length > 0);
      if (urls.length === 0) throw new Error("Ajoutez au moins une URL RSS.");
    }

    return {
      ...formData,
      url: formData.urls[0] || "",
      country: formData.language === "en" ? "US" : "FR",
    };
  }, [formData]);

  /* ---------- Preview ---------- */
  const handlePreview = async () => {
    try {
      const payload = buildFeedPayload();
      setLoading(true);
      const result = await getArticlesForFeed({ id: "preview", ...payload });
      setArticles(result);
      setOpenPreview(true);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ---------- Submit ---------- */
  const handleSubmit = async () => {
    try {
      const payload = buildFeedPayload();
      if (mode === "edit" && feed) {
        const updatedFeed = await updateFeed(feed.id, payload);
        toast.success('Feed mis à jour avec succès!');
        if (onFeedUpdated) onFeedUpdated(updatedFeed);
        if (onClose) onClose();
      } else {
        const newFeed = await addFeed(payload);
        toast.success('Feed créé avec succès!');
        if (onFeedAdded) onFeedAdded(newFeed);
        if (onClose) onClose();
      }
    } catch (err) {
      alert(`❌ Erreur: ${err.message}`);
    }
  };

  /* ---------- Stepper ---------- */
  const steps = [
    { id: 1, name: "Essentiels", icon: DocumentTextIcon },
    { id: 2, name: "Sources", icon: AdjustmentsHorizontalIcon },
    { id: 3, name: "Résumé", icon: CheckCircleIcon },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white to-slate-50 flex flex-col">
      {/* Stepper Header */}
      <header className="border-b bg-white shadow-sm flex-shrink-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3 sm:gap-6 overflow-x-auto scrollbar-thin">
          {steps.map((s, idx) => (
            <div
              key={s.id}
              className={`flex items-center gap-2 ${
                step === s.id ? "text-cerulean" : "text-slate-400"
              }`}
            >
              <s.icon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="text-xs sm:text-sm font-medium whitespace-nowrap">
                {s.name}
              </span>
              {idx < steps.length - 1 && (
                <div className="w-8 h-0.5 bg-slate-200 mx-2"></div>
              )}
            </div>
          ))}
        </div>
      </header>

      {/* Step Content */}
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 md:py-8">
          <div className="w-full max-w-full sm:max-w-2xl md:max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-md overflow-hidden">
            <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-prussian-blue">
                Informations essentielles
              </h2>
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="title">Titre du feed</Label>
                  <Input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="Titre du feed"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={2}
                    placeholder="Description..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  name="familleAchat"
                  value={formData.familleAchat}
                  onChange={handleChange}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean focus:border-transparent bg-white"
                >
                  <option value="">Famille d'achat</option>
                  <option value="it-telecom">IT & Télécom</option>
                  <option value="marketing-communication">Marketing</option>
                  <option value="finance-assurance">Finance</option>
                </select>
                <select
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean focus:border-transparent bg-white"
                >
                  <option value="fr">Français</option>
                  <option value="en">Anglais</option>
                </select>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-prussian-blue">
                Configuration des sources
              </h2>
              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                {["google-news", "rss", "hybrid"].map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setFormData((p) => ({ ...p, sourceMode: mode }))}
                    className={`flex-1 min-w-0 border rounded-lg py-2 text-sm font-medium ${
                      formData.sourceMode === mode
                        ? "border-cerulean bg-cerulean/10 text-cerulean"
                        : "border-slate-200"
                    }`}
                  >
                    {mode === "google-news" && "Google News"}
                    {mode === "rss" && "Flux RSS"}
                    {mode === "hybrid" && "Hybride"}
                  </button>
                ))}
              </div>

              {/* Google News */}
              {(formData.sourceMode === "google-news" ||
                formData.sourceMode === "hybrid") && (
                <div className="space-y-3">
                  <input
                    name="includeKeywords"
                    value={formData.includeKeywords}
                    onChange={handleChange}
                    placeholder="Mots-clés..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean focus:border-transparent"
                  />
                  <input
                    name="exactPhrase"
                    value={formData.exactPhrase}
                    onChange={handleChange}
                    placeholder="Phrase exacte"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean focus:border-transparent"
                  />
                  <input
                    name="excludeWords"
                    value={formData.excludeWords}
                    onChange={handleChange}
                    placeholder="Exclusions"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean focus:border-transparent"
                  />
                  <input
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                    placeholder="Limiter à un site"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean focus:border-transparent"
                  />
                  <input
                    name="intitle"
                    value={formData.intitle}
                    onChange={handleChange}
                    placeholder="Mots dans le titre (ex: electric vehicles)"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean focus:border-transparent"
                  />
                  <select
                    name="dateFilter"
                    value={formData.dateFilter}
                    onChange={handleChange}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cerulean focus:border-transparent bg-white"
                  >
                    <option value="">N'importe quand</option>
                    <option value="1d">Dernières 24h</option>
                    <option value="1w">Dernière semaine</option>
                    <option value="1m">Dernier mois</option>
                    <option value="3m">Derniers 3 mois</option>
                    <option value="1y">Dernière année</option>
                  </select>
                </div>
              )}

              {/* RSS */}
              {(formData.sourceMode === "rss" ||
                formData.sourceMode === "hybrid") && (
                <div className="space-y-2">
                  {formData.urls.map((url, i) => (
                    <div key={i} className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={url}
                        onChange={(e) => updateRssFeed(i, e.target.value)}
                        placeholder="https://example.com/rss"
                        className="flex-1 border rounded-lg px-3 py-2 shadow-sm"
                      />
                      {formData.urls.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRssFeed(i)}
                          className="w-full sm:w-auto text-red-500 text-sm"
                        >
                          Retirer
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addRssFeed}
                    className="text-sm text-cerulean hover:underline"
                  >
                    + Ajouter un flux RSS
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg sm:text-xl font-bold text-prussian-blue">
                Résumé & Validation
              </h2>
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <ul className="space-y-2 text-sm text-slate-700">
                  <li className="flex"><span className="font-medium w-32 flex-shrink-0">Titre :</span><span className="flex-1">{formData.title || "—"}</span></li>
                  <li className="flex"><span className="font-medium w-32 flex-shrink-0">Type :</span><span className="flex-1">{formData.sourceMode}</span></li>
                  <li className="flex"><span className="font-medium w-32 flex-shrink-0">Mots-clés :</span><span className="flex-1">{formData.includeKeywords || "—"}</span></li>
                  <li className="flex"><span className="font-medium w-32 flex-shrink-0">Phrase exacte :</span><span className="flex-1">{formData.exactPhrase || "—"}</span></li>
                  <li className="flex"><span className="font-medium w-32 flex-shrink-0">Exclusions :</span><span className="flex-1">{formData.excludeWords || "—"}</span></li>
                  <li className="flex"><span className="font-medium w-32 flex-shrink-0">Site web :</span><span className="flex-1">{formData.website || "—"}</span></li>
                  <li className="flex"><span className="font-medium w-32 flex-shrink-0">Dans le titre :</span><span className="flex-1">{formData.intitle || "—"}</span></li>
                  <li className="flex"><span className="font-medium w-32 flex-shrink-0">Date :</span><span className="flex-1">{formData.dateFilter || "—"}</span></li>
                </ul>
              </div>
              <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 pt-2">
                <button
                  onClick={handlePreview}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg font-medium border-2 border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
                  disabled={loading}
                >
                  <EyeIcon className="w-4 h-4" />
                  {loading ? "Chargement..." : "Prévisualiser"}
                </button>
                  <button
                    onClick={handleSubmit}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-lg font-medium text-black bg-cerulean hover:bg-prussian-blue shadow-sm hover:shadow-md transition-all"
                  >
                    {mode === "edit" ? "Enregistrer" : "Créer le feed"}
                  </button>
              </div>
            </div>
          )}

            {/* close content wrapper */}
            </div>

            {/* Sticky Navigation Footer */}
            <div className="sticky bottom-0 z-10 border-t border-slate-200 bg-white px-4 sm:px-6 md:px-8 py-3 sm:py-4">
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-0">
                {step > 1 ? (
                  <button
                    onClick={() => setStep(step - 1)}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <ChevronLeftIcon className="w-4 h-4" />
                    Précédent
                  </button>
                ) : (
                  <div />
                )}
                {step < 3 && (
                  <button
                    onClick={() => setStep(step + 1)}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium text-black bg-cerulean rounded-lg shadow-sm hover:bg-prussian-blue transition-colors"
                  >
                    Suivant
                    <ChevronRightIcon className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Preview Modal */}
      <PreviewModal
        open={openPreview}
        onClose={() => setOpenPreview(false)}
        articles={articles}
        loading={loading}
        filters={formData}
      />
    </div>
  );
}
