import { agentFetch } from '@/lib/agentApi';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const data = await agentFetch('/metrics');
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
