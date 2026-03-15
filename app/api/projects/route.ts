import { agentFetch } from '@/lib/agentApi';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    const data = await agentFetch('/projects');
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = await agentFetch('/projects', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
