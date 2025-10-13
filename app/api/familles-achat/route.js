import { NextResponse } from 'next/server';
import { getFamillesAchat, createFamilleAchat } from '../../services/familleAchatService';

export async function GET() {
  try {
    const familles = await getFamillesAchat();
    return NextResponse.json(familles);
  } catch (error) {
    console.error('Failed to get familles d\'achat:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const newFamille = await createFamilleAchat(body);
    return NextResponse.json(newFamille, { status: 201 });
  } catch (error) {
    console.error('Failed to create famille d\'achat:', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}

