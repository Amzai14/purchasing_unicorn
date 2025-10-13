import FamilleAchat from '../models/FamilleAchat';
import dbConnect from '../../lib/mongodb';

const permanentFamilles = [
  {
    title: 'Achats Généraux & Services aux Sites',
    description: 'Fournitures, équipements, maintenance et services généraux',
    slug: 'achats-generaux',
    isPermanent: true,
  },
  {
    title: 'Achats IT & Télécoms',
    description: 'Technologies, logiciels, infrastructures et télécommunications',
    slug: 'achats-it-telecoms',
    isPermanent: true,
  },
  {
    title: 'Ressources Humaines & Formation',
    description: 'Recrutement, formation, développement des compétences',
    slug: 'ressources-humaines-formation',
    isPermanent: true,
  },
  {
    title: 'Marketing et Communication',
    description: 'Publicité, événements, communication digitale et print',
    slug: 'marketing-communication',
    isPermanent: true,
  },
  {
    title: 'Logistique & Transport',
    description: 'Supply chain, transport, entreposage et distribution',
    slug: 'logistique-transport',
    isPermanent: true,
  },
  {
    title: 'Prestations Intellectuelles & Experts',
    description: 'Consulting, expertise, études et conseils spécialisés',
    slug: 'prestations-intellectuelles-experts',
    isPermanent: true,
  },
];

async function initializePermanentFamilles() {
  await dbConnect();
  for (const famille of permanentFamilles) {
    await FamilleAchat.findOneAndUpdate({ slug: famille.slug }, famille, { upsert: true });
  }
}

export async function getFamillesAchat() {
  await initializePermanentFamilles();
  const familles = await FamilleAchat.find({}).sort({ isPermanent: -1, title: 1 });
  return JSON.parse(JSON.stringify(familles));
}

export async function createFamilleAchat(data) {
  await dbConnect();
  const { title, description } = data;
  const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const newFamille = new FamilleAchat({ title, description, slug });
  await newFamille.save();
  return JSON.parse(JSON.stringify(newFamille));
}

export async function getFamilleAchatBySlug(slug) {
  await dbConnect();
  const famille = await FamilleAchat.findOne({ slug });
  if (!famille) {
    return null;
  }
  return JSON.parse(JSON.stringify(famille));
}
