import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Collection } from '@/models/Collection';

export async function GET(request, { params }) {
  try {
    await connectDB();
    
    const subfolder = await Collection.findById(params.id)
      .populate('category')
      .populate('parentCollection')
      .populate('articles');
    
    if (!subfolder) {
      return NextResponse.json({ error: 'Subfolder not found' }, { status: 404 });
    }
    
    return NextResponse.json({ data: subfolder });
  } catch (error) {
    console.error('Error fetching subfolder:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    await connectDB();
    
    const updates = await request.json();
    
    const subfolder = await Collection.findByIdAndUpdate(
      params.id, 
      updates, 
      { new: true }
    ).populate('category').populate('parentCollection');
    
    if (!subfolder) {
      return NextResponse.json({ error: 'Subfolder not found' }, { status: 404 });
    }
    
    return NextResponse.json({ data: subfolder });
  } catch (error) {
    console.error('Error updating subfolder:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectDB();
    
    const subfolder = await Collection.findByIdAndDelete(params.id);
    
    if (!subfolder) {
      return NextResponse.json({ error: 'Subfolder not found' }, { status: 404 });
    }
    
    return NextResponse.json({ message: 'Subfolder deleted successfully' });
  } catch (error) {
    console.error('Error deleting subfolder:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
